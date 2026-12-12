using Multi_Vendor_Marketplace.Domain.Common.Result;
using Multi_Vendor_Marketplace.Domain.Order;
using System;

namespace Multi_Vendor_Marketplace.Application.Features.Orders.Helpers
{
    public static class OrderStatusParser
    {
        public static Result<OrderStatus> Parse(string? rawStatus)
        {
            var statusStr = rawStatus?.Trim().ToLowerInvariant();
            OrderStatus? orderStatus = statusStr switch
            {
                "pending" or "placed" => OrderStatus.Pending,
                "confirmed" or "processing" or "preparing" => OrderStatus.Processing,
                "shipped" or "outfordelivery" => OrderStatus.Shipped,
                "delivered" or "completed" => OrderStatus.Delivered,
                "cancelled" => OrderStatus.Cancelled,
                _ => Enum.TryParse<OrderStatus>(rawStatus, true, out var parsed) ? parsed : null
            };

            if (!orderStatus.HasValue)
            {
                return Error.Validation(
                    "OrderStatus.Invalid",
                    $"Invalid order status '{rawStatus}'. Valid statuses are: Pending, Processing, Shipped, Delivered, Cancelled.");
            }

            return orderStatus.Value;
        }
    }
}
