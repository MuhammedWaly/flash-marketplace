using FluentValidation;

namespace Multi_Vendor_Marketplace.Application.Features.Payments.Commands.CreateCheckoutSession
{
    public class CreateCheckoutSessionCommandValidator : AbstractValidator<CreateCheckoutSessionCommand>
    {
        public CreateCheckoutSessionCommandValidator()
        {
            RuleFor(x => x.OrderId).NotEmpty().WithMessage("OrderId is required.");
        }
    }
}
