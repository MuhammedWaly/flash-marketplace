using MediatR;
using Multi_Vendor_Marketplace.Domain.Common.Result;

namespace Multi_Vendor_Marketplace.Application.Features.Payments.Commands.ProcessWebhook
{
    public record ProcessStripeWebhookCommand(
        string RawBody,
        string SignatureHeader
    ) : IRequest<Result<Success>>;
}
