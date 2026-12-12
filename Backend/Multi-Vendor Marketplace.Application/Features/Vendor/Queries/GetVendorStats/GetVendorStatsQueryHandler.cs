using MediatR;
using Microsoft.EntityFrameworkCore;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Dtos;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using Multi_Vendor_Marketplace.Domain.Order;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorStats
{
    public class GetVendorStatsQueryHandler(
        IAppDbContext context,
        ICurrentUserService currentUserService) : IRequestHandler<GetVendorStatsQuery, Result<VendorStatsDto>>
    {
        public async Task<Result<VendorStatsDto>> Handle(GetVendorStatsQuery request, CancellationToken cancellationToken)
        {
            var userId = currentUserService.UserId;
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Error.Unauthorized("User.Unauthorized", "User is not authenticated.");
            }

            var restaurant = await context.Resturants
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.OwnerId == userId, cancellationToken);

            if (restaurant is null)
            {
                return Error.NotFound("Vendor.RestaurantNotFound", "No restaurant was found associated with your vendor account.");
            }

            var merchant = await context.Merchants
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.UserId == userId, cancellationToken);

            var todayUtc = DateTime.UtcNow.Date;

            var orderCounts = await context.Orders
                .AsNoTracking()
                .Where(o => o.ResturantId == restaurant.Id
                    && (o.PaymentStatus == PaymentStatus.Paid
                        || (o.PaymentMethod != "CreditCard" && o.PaymentMethod != "Stripe")))
                .GroupBy(_ => 1)
                .Select(g => new
                {
                    Today = g.Count(o => o.CreatedAt >= todayUtc),
                    Pending = g.Count(o => o.Status == OrderStatus.Pending),
                    Active = g.Count(o => o.Status == OrderStatus.Processing || o.Status == OrderStatus.Shipped),
                    Completed = g.Count(o => o.Status == OrderStatus.Delivered),
                    Total = g.Count()
                })
                .FirstOrDefaultAsync(cancellationToken);

            var totalRevenue = merchant?.Balance ?? 0m;

            return new VendorStatsDto(
                restaurant.Id,
                restaurant.Name,
                totalRevenue,
                orderCounts?.Today ?? 0,
                orderCounts?.Pending ?? 0,
                orderCounts?.Active ?? 0,
                restaurant.AverageRating,
                restaurant.ReviewCount,
                restaurant.IsOpen,
                orderCounts?.Completed ?? 0,
                orderCounts?.Total ?? 0
            );
        }
    }
}
