using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Multi_Vendor_Marketplace.Domain.Users;

namespace Multi_Vendor_Marketplace.Infrastructures.Configuration
{
    internal class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
    {
        public void Configure(EntityTypeBuilder<RefreshToken> builder)
        {
            builder.HasKey(e => e.Id);
            builder.HasIndex(e => e.Token).IsUnique();
            builder.Property(e => e.Token).IsRequired().HasMaxLength(256);
        }
    }
}
