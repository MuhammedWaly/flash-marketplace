using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Multi_Vendor_Marketplace.Domain.Merchant;

namespace Multi_Vendor_Marketplace.Infrastructures.Configuration
{
    internal class MerchantConfiguration : IEntityTypeConfiguration<Merchant>
    {
        public void Configure(EntityTypeBuilder<Merchant> builder)
        {
            builder.HasKey(e => e.Id);
            builder.HasIndex(e => e.UserId).IsUnique();
            builder.Property(e => e.UserId).IsRequired();
            builder.Property(e => e.Balance).HasPrecision(18, 2);
            builder.Property(e => e.CommissionRate).HasPrecision(18, 2);
            builder.Property(e => e.StripeAccountId).HasMaxLength(100);
        }
    }
}
