using MediatR;
using Multi_Vendor_Marketplace.Domain.Common;

namespace Multi_Vendor_Marketplace.Application.Common.Events
{
    public sealed record DomainEventNotification<TDomainEvent>(TDomainEvent DomainEvent) : INotification
        where TDomainEvent : IDomainEvent;
}
