using MassTransit;
using Microsoft.Extensions.Logging;
using Multi_Vendor_Marketplace.Contracts.Events;
using System;
using System.Collections.Generic;
using System.Text;

namespace Multi_Vendor_Marketplace.Application.Features.Orders.Consumers
{
    public class OrderCreatedEmailConsumer(
     ILogger<OrderCreatedEmailConsumer> logger) : IConsumer<OrderCreatedEvent>
    {
        public Task Consume(ConsumeContext<OrderCreatedEvent> context)
        {
            // دي البيانات اللي جت من RabbitMQ
            var order = context.Message;

            logger.LogInformation(
                "RabbitMQ Consumer received Order {OrderNumber} for {Email} (Total: {Total} EGP)",
                order.OrderId,
                order.CustomerEmail,
                order.TotalAmount);

            // هنا تقدر تحط كود إرسال الإيميل أو SMS أو أي شغل في الخلفية
            return Task.CompletedTask;
        }
    }

}
