using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Multi_Vendor_Marketplace.Domain.Review;

namespace Multi_Vendor_Marketplace.Infrastructures.Configuration
{
    internal class ReviewConfiguration : IEntityTypeConfiguration<Review>
    {
        public void Configure(EntityTypeBuilder<Review> builder)
        {
            builder.HasKey(e => e.Id);
            builder.Property(e => e.Rating).IsRequired();
            builder.Property(e => e.Comment).HasMaxLength(1000);

            builder.HasOne(e => e.Customer)
                .WithMany()
                .HasForeignKey(e => e.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Resturant)
                .WithMany()
                .HasForeignKey(e => e.ResturantId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Dish)
                .WithMany()
                .HasForeignKey(e => e.DishId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Order)
                .WithMany()
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.SetNull);
        }
    }
}
