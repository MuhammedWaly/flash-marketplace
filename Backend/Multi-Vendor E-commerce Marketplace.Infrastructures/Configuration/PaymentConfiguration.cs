using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Multi_Vendor_Marketplace.Domain.Payments;

namespace Multi_Vendor_Marketplace.Infrastructures.Configuration
{
    internal class PaymentConfiguration : IEntityTypeConfiguration<Payment>
    {
        public void Configure(EntityTypeBuilder<Payment> builder)
        {
            builder.HasKey(e => e.Id);
            builder.Property(e => e.Amount).HasPrecision(18, 2);
            builder.Property(e => e.PlatformFee).HasPrecision(18, 2);
            builder.Property(e => e.MerchantEarnings).HasPrecision(18, 2);
            builder.Property(e => e.Currency).HasMaxLength(10);
            builder.Property(e => e.StripeCheckoutSessionId).HasMaxLength(255);
            builder.Property(e => e.StripePaymentIntentId).HasMaxLength(255);
            builder.Property(e => e.FailureReason).HasMaxLength(1000);

            builder.HasIndex(e => e.OrderId);
            builder.HasIndex(e => e.StripeCheckoutSessionId);
            builder.HasIndex(e => e.StripePaymentIntentId);

            builder.HasOne(e => e.Order)
                .WithMany()
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Customer)
                .WithMany()
                .HasForeignKey(e => e.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Merchant)
                .WithMany()
                .HasForeignKey(e => e.MerchantId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    internal class ProcessedWebhookEventConfiguration : IEntityTypeConfiguration<ProcessedWebhookEvent>
    {
        public void Configure(EntityTypeBuilder<ProcessedWebhookEvent> builder)
        {
            builder.HasKey(e => e.EventId);
            builder.Property(e => e.EventId).HasMaxLength(255);
            builder.Property(e => e.EventType).HasMaxLength(100);
        }
    }
}
