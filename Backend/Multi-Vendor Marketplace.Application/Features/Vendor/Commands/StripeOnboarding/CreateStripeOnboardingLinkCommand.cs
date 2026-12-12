using MediatR;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Dtos;
using Multi_Vendor_Marketplace.Domain.Common.Result;

namespace Multi_Vendor_Marketplace.Application.Features.Vendor.Commands.StripeOnboarding
{
    public record CreateStripeOnboardingLinkCommand : IRequest<Result<StripeOnboardingDto>>;
}
