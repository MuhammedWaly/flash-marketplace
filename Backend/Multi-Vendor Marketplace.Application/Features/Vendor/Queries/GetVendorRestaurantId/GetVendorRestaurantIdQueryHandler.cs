using MediatR;
using Microsoft.EntityFrameworkCore;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorRestaurantId
{
    public class GetVendorRestaurantIdQueryHandler(
        IAppDbContext context,
        ICurrentUserService currentUserService) : IRequestHandler<GetVendorRestaurantIdQuery, Result<Guid>>
    {
        public async Task<Result<Guid>> Handle(GetVendorRestaurantIdQuery request, CancellationToken cancellationToken)
        {
            var userId = currentUserService.UserId;
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Error.Unauthorized("User.Unauthorized", "User is not authenticated.");
            }

            var restaurantId = await context.Resturants
                .AsNoTracking()
                .Where(r => r.OwnerId == userId)
                .Select(r => (Guid?)r.Id)
                .FirstOrDefaultAsync(cancellationToken);

            if (!restaurantId.HasValue)
            {
                return Error.NotFound("Vendor.RestaurantNotFound", "Restaurant profile was not found.");
            }

            return restaurantId.Value;
        }
    }
}
