using MediatR;
using Multi_Vendor_Marketplace.Application.Features.Payments.Dtos;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System;

namespace Multi_Vendor_Marketplace.Application.Features.Payments.Queries.GetPaymentStatus
{
    public record GetPaymentStatusQuery(Guid OrderId) : IRequest<Result<PaymentStatusDto>>;
}
