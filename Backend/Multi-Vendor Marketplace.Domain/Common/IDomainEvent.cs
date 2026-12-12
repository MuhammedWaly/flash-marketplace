using System;

namespace Multi_Vendor_Marketplace.Domain.Common
{
    public interface IDomainEvent
    {
        Guid EventId => Guid.NewGuid();
        DateTime OccurredOn => DateTime.UtcNow;
    }
}
