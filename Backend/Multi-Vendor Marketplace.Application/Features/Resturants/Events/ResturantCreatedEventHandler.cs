using MediatR;
using Microsoft.Extensions.Logging;
using Multi_Vendor_Marketplace.Application.Common.Events;
using Multi_Vendor_Marketplace.Domain.Resturants.Events;

namespace Multi_Vendor_Marketplace.Application.Features.Resturants.Events
{
    public class ResturantCreatedEventHandler(ILogger<ResturantCreatedEventHandler> logger)
        : INotificationHandler<DomainEventNotification<ResturantCreatedEvent>>
    {
        public Task Handle(DomainEventNotification<ResturantCreatedEvent> notification, CancellationToken cancellationToken)
        {
            var domainEvent = notification.DomainEvent;

            logger.LogInformation("Domain Event Handled: Restaurant '{ResturantName}' (Id: {ResturantId}) was created successfully.",
                domainEvent.Name,
                domainEvent.ResturantId);

            return Task.CompletedTask;
        }
    }
}
