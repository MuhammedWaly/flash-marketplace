using MassTransit;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Common.Options;
using Multi_Vendor_Marketplace.Application.Common.Utilities;
using Multi_Vendor_Marketplace.Application.Features.Cart.Dtos;
using Multi_Vendor_Marketplace.Application.Features.Orders.Dtos;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using Multi_Vendor_Marketplace.Domain.Customer;
using Multi_Vendor_Marketplace.Domain.Dishes;
using Multi_Vendor_Marketplace.Domain.Order;
using Multi_Vendor_Marketplace.Domain.OrderItem;
using Multi_Vendor_Marketplace.Domain.Resturants;
using Multi_Vendor_Marketplace.Contracts.Events;
namespace Multi_Vendor_Marketplace.Application.Features.Orders.Commands.Checkout
{
    public class CheckoutCommandHandler(
        ICartService cartService,
        IAppDbContext context,
        ICurrentUserService currentUserService,
        IPublishEndpoint publishEndpoint,
        IOptions<PlatformOptions>? platformOptions = null) : IRequestHandler<CheckoutCommand, Result<OrderDto>>
    {
        private readonly PlatformOptions _platformOptions = platformOptions?.Value ?? new PlatformOptions();
  
        public async Task<Result<OrderDto>> Handle(CheckoutCommand command, CancellationToken cancellationToken)
        {
            var userId = currentUserService.UserId;
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Error.Unauthorized("User.Unauthorized", "User is not authenticated.");
            }

            // 1. Fetch Cart from HybridCache
            var cart = await cartService.GetCartAsync(userId, cancellationToken);
            if (cart.Items.Count == 0 || !cart.ResturantId.HasValue)
            {
                return Error.Validation("Cart.Empty", "Your cart is empty. Please add items before checking out.");
            }

            // 2. Load Customer Profile
            var customer = await context.Customers
                .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);

            if (customer is null)
            {
                return Error.NotFound("Customer.NotFound", "Customer profile was not found. Please complete your registration.");
            }

            // 3. Load Restaurant & Merchant Owner
            var resturant = await context.Resturants
                .FirstOrDefaultAsync(r => r.Id == cart.ResturantId.Value, cancellationToken);

            if (resturant is null)
            {
                return Error.NotFound("Resturant.NotFound", "The selected restaurant was not found or is no longer available.");
            }

            var merchant = await context.Merchants
                .FirstOrDefaultAsync(m => m.UserId == resturant.OwnerId, cancellationToken);

            if (merchant is null)
            {
                return Error.NotFound("Merchant.NotFound", "The merchant profile for the selected restaurant was not found.");
            }

            // 4. Re-Validation of Real-Time Dishes & Prices from Database
            var dishesResult = await ValidateAndSyncCartDishesAsync(cart, resturant.Id, cancellationToken);
            if (dishesResult.IsError)
            {
                return dishesResult.Errors;
            }

            var currentDishes = dishesResult.Value;

            // 5. Execute Order Creation within an Atomic Database Transaction
            await using var transaction = await context.BeginTransactionAsync(cancellationToken);

            try
            {
                var orderId = Guid.NewGuid();
                var orderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}";
                var subTotal = cart.Items.Sum(i => currentDishes[i.DishId].Price * i.Quantity);

                var shippingAddress = ResolveShippingAddress(command.ShippingAddress, customer);

                if (command.DeliveryLatitude.HasValue &&
                    command.DeliveryLongitude.HasValue &&
                    command.DeliveryLatitude.Value is >= -90.0 and <= 90.0 &&
                    command.DeliveryLongitude.Value is >= -180.0 and <= 180.0)
                {
                    customer.SetDeliveryLocation(
                        command.DeliveryLatitude.Value,
                        command.DeliveryLongitude.Value,
                        shippingAddress);
                }

                var shippingFeeResult = CalculateShippingFee(customer, resturant, _platformOptions.DefaultShippingFee);
                if (shippingFeeResult.IsError)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return shippingFeeResult.Errors;
                }

                var orderResult = Order.Create(
                    orderId,
                    orderNumber,
                    customer.Id,
                    resturant.Id,
                    subTotal,
                    shippingFeeResult.Value,
                    shippingAddress,
                    command.PaymentMethod ?? "CashOnDelivery"
                );

                if (orderResult.IsError)
                {
                    return orderResult.Errors;
                }

                var order = orderResult.Value;
                context.Orders.Add(order);

                var commissionRate = merchant.CommissionRate > 0 ? merchant.CommissionRate : _platformOptions.DefaultCommissionRate;
                var orderItemDtosResult = CreateOrderItems(order.Id, merchant.Id, commissionRate, cart.Items, currentDishes);
                if (orderItemDtosResult.IsError)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return orderItemDtosResult.Errors;
                }

                var isOnlineCardPayment = string.Equals(order.PaymentMethod, "CreditCard", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(order.PaymentMethod, "Stripe", StringComparison.OrdinalIgnoreCase);

                if (!isOnlineCardPayment)
                {
                    // 6. Stage OrderCreatedEvent in MassTransit EF Core Outbox immediately for CashOnDelivery orders
                    await publishEndpoint.Publish(new OrderCreatedEvent
                    {
                        OrderId = order.Id,
                        OrderNumber = order.OrderNumber,
                        CustomerId = customer.Id,
                        ResturantId = order.ResturantId,
                        CustomerEmail = customer.Email,
                        TotalAmount = order.TotalAmount,
                        CreatedAt = order.CreatedAt
                    }, cancellationToken);
                }

                await context.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);

                // 7. Clear Shopping Cart from HybridCache on Successful Order
                await cartService.ClearCartAsync(userId, cancellationToken);

                var orderDto = BuildOrderDto(order, resturant.Name, customer, orderItemDtosResult.Value);

                return orderDto;
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }

        private async Task<Result<Dictionary<Guid, Dish>>> ValidateAndSyncCartDishesAsync(
            CartDto cart,
            Guid resturantId,
            CancellationToken cancellationToken)
        {
            var dishIds = cart.Items.Select(i => i.DishId).Distinct().ToList();
            var currentDishes = await context.Dishes
                .Where(d => dishIds.Contains(d.Id) && d.ResturantId == resturantId)
                .ToDictionaryAsync(d => d.Id, cancellationToken);

            if (currentDishes.Count != dishIds.Count)
            {
                return Error.Conflict("Order.DishesUnavailable", "One or more dishes in your cart are no longer available on the restaurant's menu.");
            }

            var priceChanges = new List<string>();
            foreach (var cartItem in cart.Items)
            {
                if (currentDishes.TryGetValue(cartItem.DishId, out var currentDish) && currentDish.Price != cartItem.UnitPrice)
                {
                    priceChanges.Add($"'{currentDish.Name}' was {cartItem.UnitPrice:F2} EGP, now {currentDish.Price:F2} EGP");
                    cartItem.UnitPrice = currentDish.Price;
                }
            }

            if (priceChanges.Count != 0)
            {
                await cartService.SetCartAsync(cart, cancellationToken);

                return Error.Conflict(
                    "Order.PriceChanged",
                    $"Prices have changed for some items in your cart: {string.Join("; ", priceChanges)}. Your cart has been updated with the latest prices. Please review and confirm your order."
                );
            }

            return currentDishes;
        }

        private static string ResolveShippingAddress(string? requestedAddress, Customer customer)
        {
            if (!string.IsNullOrWhiteSpace(requestedAddress))
            {
                return requestedAddress.Trim();
            }

            return !string.IsNullOrWhiteSpace(customer.DeliveryAddressTitle)
                ? customer.DeliveryAddressTitle
                : "عنوان التوصيل المحدد";
        }

        private static Result<decimal> CalculateShippingFee(Customer customer, Resturant resturant, decimal defaultShippingFee)
        {
            if (!customer.HasDeliveryLocation || !resturant.HasLocation)
            {
                return defaultShippingFee;
            }

            var distanceKm = GeoDistanceCalculator.CalculateDistanceKm(
                customer.Latitude!.Value,
                customer.Longitude!.Value,
                resturant.Latitude!.Value,
                resturant.Longitude!.Value
            );

            if (distanceKm > resturant.DeliveryRadiusKm)
            {
                return Error.Validation(
                    "Order.OutOfDeliveryRange",
                    $"عنوان التوصيل الخاص بك يبعد {distanceKm:F1} كم، وهو خارج نطاق التوصيل المتاح للمطعم ({resturant.DeliveryRadiusKm:F1} كم)."
                );
            }

            return GeoDistanceCalculator.CalculateDeliveryFee(distanceKm);
        }

        private Result<List<OrderItemDto>> CreateOrderItems(
            Guid orderId,
            Guid merchantId,
            decimal commissionRate,
            IEnumerable<CartItemDto> cartItems,
            IReadOnlyDictionary<Guid, Dish> currentDishes)
        {
            var orderItemDtos = new List<OrderItemDto>();

            foreach (var cartItem in cartItems)
            {
                var dish = currentDishes[cartItem.DishId];
                var itemResult = OrderItem.Create(
                    Guid.NewGuid(),
                    orderId,
                    dish.Id,
                    merchantId,
                    dish.Name,
                    dish.Price,
                    cartItem.Quantity,
                    commissionRate
                );

                if (itemResult.IsError)
                {
                    return itemResult.Errors;
                }

                var orderItem = itemResult.Value;
                context.OrderItems.Add(orderItem);

                orderItemDtos.Add(new OrderItemDto(
                    orderItem.Id,
                    dish.Id,
                    dish.Name,
                    dish.Price,
                    cartItem.Quantity,
                    orderItem.TotalPrice
                ));
            }

            return orderItemDtos;
        }

        private static OrderDto BuildOrderDto(
            Order order,
            string resturantName,
            Customer customer,
            List<OrderItemDto> orderItemDtos)
        {
            return new OrderDto(
                order.Id,
                order.OrderNumber,
                order.CustomerId,
                order.ResturantId,
                resturantName,
                order.Status.ToString(),
                order.PaymentStatus.ToString(),
                order.SubTotal,
                order.ShippingFee,
                order.TotalAmount,
                order.ShippingAddress,
                order.PaymentMethod,
                order.CreatedAt,
                orderItemDtos,
                CustomerName: $"{customer.FirstName} {customer.LastName}".Trim(),
                CustomerPhone: customer.PhoneNumber,
                DeliveryLocation: customer.HasDeliveryLocation
                    ? new DeliveryLocationDto(customer.Latitude, customer.Longitude, customer.DeliveryAddressTitle)
                    : null
            );
        }
    }
}
