using MediatR;
using Microsoft.EntityFrameworkCore;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Vendor.Commands.UpdateVendorMedia
{
    public class UpdateVendorMediaCommandHandler(
        IAppDbContext context,
        ICurrentUserService currentUserService) : IRequestHandler<UpdateVendorMediaCommand, Result<VendorMediaDto>>
    {
        public async Task<Result<VendorMediaDto>> Handle(UpdateVendorMediaCommand command, CancellationToken cancellationToken)
        {
            var userId = currentUserService.UserId;
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Error.Unauthorized("User.Unauthorized", "User is not authenticated.");
            }

            var restaurant = await context.Resturants
                .FirstOrDefaultAsync(r => r.OwnerId == userId, cancellationToken);

            if (restaurant is null)
            {
                return Error.NotFound("Vendor.RestaurantNotFound", "Restaurant profile was not found.");
            }

            if (command.LogoUrl is not null)
            {
                restaurant.LogoUrl = command.LogoUrl;
            }

            if (command.CoverImageUrl is not null)
            {
                restaurant.CoverImageUrl = command.CoverImageUrl;
            }

            await context.SaveChangesAsync(cancellationToken);

            return new VendorMediaDto(
                restaurant.Id,
                restaurant.Name,
                restaurant.LogoUrl,
                restaurant.CoverImageUrl
            );
        }
    }
}
