using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Multi_Vendor_Marketplace.Domain.Customer;

namespace Multi_Vendor_Marketplace.Infrastructures.Configuration
{
    internal class CustomerConfiguration : IEntityTypeConfiguration<Customer>
    {
        public void Configure(EntityTypeBuilder<Customer> builder)
        {
            builder.HasKey(e => e.Id);
            builder.HasIndex(e => e.UserId).IsUnique();
            builder.Property(e => e.UserId).IsRequired();
            builder.Property(e => e.DeliveryAddressTitle).HasMaxLength(250);
            builder.Ignore(e => e.Addresses);
            builder.Ignore(e => e.Orders);
            builder.Ignore(e => e.Reviews);
        }
    }
}
