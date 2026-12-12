using MassTransit;
using MediatR;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Multi_Vendor_Marketplace.Application.Common.Events;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Domain.Common;
using Multi_Vendor_Marketplace.Domain.Resturants;
using Multi_Vendor_Marketplace.Domain.Users;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Infrastructures.Data
{
    internal class AppDbContext(
        DbContextOptions<AppDbContext> options,
        IPublisher? publisher = null) : IdentityDbContext<User>(options), IAppDbContext
    {
        public DbSet<Resturant> Resturants { get; set; } = null!;
        public DbSet<Domain.Dishes.Dish> Dishes { get; set; } = null!;
        public DbSet<Domain.Users.RefreshToken> RefreshTokens { get; set; } = null!;
        public DbSet<Domain.Customer.Customer> Customers { get; set; } = null!;
        public DbSet<Domain.Merchant.Merchant> Merchants { get; set; } = null!;
        public DbSet<Domain.Order.Order> Orders { get; set; } = null!;
        public DbSet<Domain.OrderItem.OrderItem> OrderItems { get; set; } = null!;
        public DbSet<Domain.Review.Review> Reviews { get; set; } = null!;
        public DbSet<Domain.Payments.Payment> Payments { get; set; } = null!;
        public DbSet<Domain.Payments.ProcessedWebhookEvent> ProcessedWebhookEvents { get; set; } = null!;

        public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
            => Database.BeginTransactionAsync(cancellationToken);

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            modelBuilder.AddInboxStateEntity();
            modelBuilder.AddOutboxMessageEntity();
            modelBuilder.AddOutboxStateEntity();
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        }

        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            // Publish domain events before committing so handlers participate atomically in the same save
            if (publisher is not null)
            {
                await PublishDomainEventsAsync(cancellationToken);
            }

            return await base.SaveChangesAsync(cancellationToken);
        }

        private async Task PublishDomainEventsAsync(CancellationToken cancellationToken)
        {
            while (true)
            {
                var entities = ChangeTracker
                    .Entries<Entity>()
                    .Where(e => e.Entity.DomainEvents.Count != 0)
                    .Select(e => e.Entity)
                    .ToList();

                if (entities.Count == 0)
                {
                    break;
                }

                var domainEvents = entities
                    .SelectMany(e => e.DomainEvents)
                    .ToList();

                entities.ForEach(e => e.ClearDomainEvents());

                foreach (var domainEvent in domainEvents)
                {
                    var notificationType = typeof(DomainEventNotification<>).MakeGenericType(domainEvent.GetType());
                    var notification = Activator.CreateInstance(notificationType, domainEvent)!;
                    await publisher!.Publish(notification, cancellationToken);
                }
            }
        }
    }
}
