using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Multi_Vendor_Marketplace.Domain.Order;
using Multi_Vendor_Marketplace.Domain.OrderItem;

namespace Multi_Vendor_Marketplace.Infrastructures.Configuration
{
    internal class OrderConfiguration : IEntityTypeConfiguration<Order>
    {
        public void Configure(EntityTypeBuilder<Order> builder)
        {
            builder.HasKey(e => e.Id);
            builder.HasIndex(e => e.OrderNumber).IsUnique();
            builder.Property(e => e.OrderNumber).IsRequired().HasMaxLength(50);
            builder.Property(e => e.SubTotal).HasPrecision(18, 2);
            builder.Property(e => e.ShippingFee).HasPrecision(18, 2);
            builder.Property(e => e.TotalAmount).HasPrecision(18, 2);
            builder.Property(e => e.ShippingAddress).HasMaxLength(500);
            builder.Property(e => e.PaymentMethod).HasMaxLength(50);

            builder.HasOne(e => e.Customer)
                .WithMany()
                .HasForeignKey(e => e.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Resturant)
                .WithMany()
                .HasForeignKey(e => e.ResturantId)
                .OnDelete(DeleteBehavior.SetNull);

            builder.HasMany(e => e.OrderItems)
                .WithOne(e => e.Order)
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }

    internal class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
    {
        public void Configure(EntityTypeBuilder<OrderItem> builder)
        {
            builder.HasKey(e => e.Id);
            builder.Property(e => e.ProductName).IsRequired().HasMaxLength(150);
            builder.Property(e => e.UnitPrice).HasPrecision(18, 2);
            builder.Property(e => e.TotalPrice).HasPrecision(18, 2);
            builder.Property(e => e.CommissionAmount).HasPrecision(18, 2);
            builder.Property(e => e.MerchantEarnings).HasPrecision(18, 2);

            builder.HasOne(e => e.Merchant)
                .WithMany()
                .HasForeignKey(e => e.MerchantId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
