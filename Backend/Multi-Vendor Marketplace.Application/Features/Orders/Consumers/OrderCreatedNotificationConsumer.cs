using MassTransit;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Features.Orders.Dtos;
using Multi_Vendor_Marketplace.Contracts.Events;
using System.Linq;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Orders.Consumers
{
    public class OrderCreatedNotificationConsumer(
        IAppDbContext context,
        IOrderNotificationService orderNotificationService,
        ILogger<OrderCreatedNotificationConsumer> logger) : IConsumer<OrderCreatedEvent>
    {
        public async Task Consume(ConsumeContext<OrderCreatedEvent> contextMessage)
        {
            var msg = contextMessage.Message;
            var cancellationToken = contextMessage.CancellationToken;

            if (!msg.ResturantId.HasValue)
            {
                logger.LogWarning("OrderCreatedEvent for Order {OrderId} has no ResturantId; skipping SignalR notification.", msg.OrderId);
                return;
            }

            var order = await context.Orders
                .AsNoTracking()
                .Include(o => o.OrderItems)
                .Include(o => o.Customer)
                .Include(o => o.Resturant)
                .FirstOrDefaultAsync(o => o.Id == msg.OrderId, cancellationToken);

            if (order is null)
            {
                logger.LogWarning("Order {OrderId} was not found when broadcasting SignalR notification.", msg.OrderId);
                return;
            }

            var orderItemDtos = order.OrderItems.Select(i => new OrderItemDto(
                i.Id,
                i.ProductId,
                i.ProductName,
                i.UnitPrice,
                i.Quantity,
                i.TotalPrice
            )).ToList();

            var orderDto = new OrderDto(
                order.Id,
                order.OrderNumber,
                order.CustomerId,
                order.ResturantId,
                order.Resturant?.Name ?? string.Empty,
                order.Status.ToString(),
                order.PaymentStatus.ToString(),
                order.SubTotal,
                order.ShippingFee,
                order.TotalAmount,
                order.ShippingAddress,
                order.PaymentMethod,
                order.CreatedAt,
                orderItemDtos,
                CustomerName: order.Customer is not null
                    ? $"{order.Customer.FirstName} {order.Customer.LastName}".Trim()
                    : null,
                CustomerPhone: order.Customer?.PhoneNumber,
                DeliveryLocation: order.Customer?.HasDeliveryLocation == true
                    ? new DeliveryLocationDto(
                        order.Customer.Latitude,
                        order.Customer.Longitude,
                        order.Customer.DeliveryAddressTitle)
                    : null
            );

            await orderNotificationService.NotifyNewOrderAsync(
                msg.ResturantId.Value,
                orderDto,
                cancellationToken);
        }
    }
}
