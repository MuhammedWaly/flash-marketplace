using MassTransit;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Common.Options;
using Multi_Vendor_Marketplace.Application.Features.Payments.Dtos;
using Multi_Vendor_Marketplace.Contracts.Events;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using Multi_Vendor_Marketplace.Domain.Order;
using Multi_Vendor_Marketplace.Domain.Payments;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Payments.Queries.GetPaymentStatus
{
    public class GetPaymentStatusQueryHandler(
        IAppDbContext context,
        ICurrentUserService currentUserService,
        IOptions<PlatformOptions>? platformOptions = null,
        IStripeConnectService? stripeConnectService = null,
        IPublishEndpoint? publishEndpoint = null) : IRequestHandler<GetPaymentStatusQuery, Result<PaymentStatusDto>>
    {
        private readonly PlatformOptions _platformOptions = platformOptions?.Value ?? new PlatformOptions();

        public async Task<Result<PaymentStatusDto>> Handle(GetPaymentStatusQuery request, CancellationToken cancellationToken)
        {
            var userId = currentUserService.UserId;
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Error.Unauthorized("User.Unauthorized", "User is not authenticated.");
            }

            var order = await context.Orders
                .Include(o => o.Customer)
                .Include(o => o.Resturant)
                .FirstOrDefaultAsync(o => o.Id == request.OrderId, cancellationToken);

            if (order is null)
            {
                return Error.NotFound("Order.NotFound", "The requested order was not found.");
            }

            // Verify access: Customer who owns the order OR Vendor who owns the restaurant OR Admin
            var isCustomerOwner = order.Customer?.UserId == userId;
            var isRestaurantOwner = order.Resturant?.OwnerId == userId;
            var isAdmin = currentUserService.IsAdmin;

            if (!isCustomerOwner && !isRestaurantOwner && !isAdmin)
            {
                return PaymentError.UnauthorizedCustomer;
            }

            var payment = await context.Payments
                .Where(p => p.OrderId == order.Id)
                .OrderByDescending(p => p.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);

            // Fallback sync with Stripe Checkout Session when webhook hasn't arrived yet (e.g. local dev without stripe listen)
            if (order.PaymentStatus == PaymentStatus.Pending
                && stripeConnectService is not null
                && payment is not null
                && !string.IsNullOrWhiteSpace(payment.StripeCheckoutSessionId))
            {
                var sessionStatus = await stripeConnectService.GetCheckoutSessionStatusAsync(
                    payment.StripeCheckoutSessionId,
                    cancellationToken);

                if (sessionStatus is not null)
                {
                    if (string.Equals(sessionStatus.PaymentStatus, "paid", StringComparison.OrdinalIgnoreCase))
                    {
                        payment.MarkAsSucceeded(sessionStatus.PaymentIntentId);
                        order.UpdatePaymentStatus(PaymentStatus.Paid);
                        if (order.Status == OrderStatus.Pending)
                        {
                            order.UpdateStatus(OrderStatus.Processing);
                        }

                        if (publishEndpoint is not null)
                        {
                            await publishEndpoint.Publish(new OrderCreatedEvent
                            {
                                OrderId = order.Id,
                                OrderNumber = order.OrderNumber,
                                CustomerId = order.CustomerId,
                                ResturantId = order.ResturantId,
                                CustomerEmail = order.Customer?.Email ?? string.Empty,
                                TotalAmount = order.TotalAmount,
                                CreatedAt = order.CreatedAt
                            }, cancellationToken);
                        }

                        await context.SaveChangesAsync(cancellationToken);
                    }
                    else if (string.Equals(sessionStatus.Status, "expired", StringComparison.OrdinalIgnoreCase))
                    {
                        payment.MarkAsFailed("Checkout session expired", sessionStatus.PaymentIntentId);
                        order.UpdatePaymentStatus(PaymentStatus.Failed);
                        await context.SaveChangesAsync(cancellationToken);
                    }
                }
            }

            return new PaymentStatusDto(
                order.Id,
                order.OrderNumber,
                order.Status.ToString(),
                order.PaymentStatus.ToString(),
                payment?.Amount ?? order.TotalAmount,
                payment?.Currency ?? _platformOptions.DefaultCurrency,
                payment?.StripePaymentIntentId,
                payment?.FailureReason,
                payment?.CreatedAt ?? order.CreatedAt,
                payment?.UpdatedAt
            );
        }
    }
}
