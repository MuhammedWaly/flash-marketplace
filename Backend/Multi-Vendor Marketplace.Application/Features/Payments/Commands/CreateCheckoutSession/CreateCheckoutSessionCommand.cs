using MediatR;
using Multi_Vendor_Marketplace.Application.Features.Payments.Dtos;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System;

namespace Multi_Vendor_Marketplace.Application.Features.Payments.Commands.CreateCheckoutSession
{
    public record CreateCheckoutSessionCommand(Guid OrderId) : IRequest<Result<CheckoutSessionDto>>;
}
