using MediatR;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System;

namespace Multi_Vendor_Marketplace.Application.Features.Vendor.Commands.UpdateVendorMedia
{
    public record VendorMediaDto(
        Guid Id,
        string Name,
        string? LogoUrl,
        string? CoverImageUrl
    );

    public record UpdateVendorMediaCommand(
        string? LogoUrl,
        string? CoverImageUrl
    ) : IRequest<Result<VendorMediaDto>>;
}
