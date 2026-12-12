using System;
using System.Collections.Generic;
using System.Text;

namespace Multi_Vendor_Marketplace.Contracts.Events
{
    public class OrderCreatedEvent
    {
        public Guid OrderId { get; init; }
        public string OrderNumber { get; init; } = string.Empty;
        public Guid CustomerId { get; init; }
        public Guid? ResturantId { get; init; }
        public string CustomerEmail { get; init; } = string.Empty;
        public decimal TotalAmount { get; init; }
        public DateTime CreatedAt { get; init; }
    }
}
