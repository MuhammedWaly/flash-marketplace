using MediatR;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System;

namespace Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorRestaurantId
{
    public record GetVendorRestaurantIdQuery : IRequest<Result<Guid>>;
}
