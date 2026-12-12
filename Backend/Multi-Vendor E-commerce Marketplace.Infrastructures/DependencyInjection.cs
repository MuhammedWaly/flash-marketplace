using MassTransit;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Common.Options;
using Multi_Vendor_Marketplace.Domain.Users;
using Multi_Vendor_Marketplace.Infrastructures.Authentication;
using Multi_Vendor_Marketplace.Infrastructures.Data;
using Multi_Vendor_Marketplace.Infrastructures.Services;
using Multi_Vendor_Marketplace.Infrastructures.Stripe;
using StackExchange.Redis;
using System;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Infrastructures
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddDbContext<AppDbContext>(options =>
                options.UseSqlServer(configuration.GetConnectionString("DefaultConnection")));

            services.AddIdentityCore<User>(options =>
            {
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.Password.RequiredLength = 6;
            })
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>();

            services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
            services.AddScoped<IJwtProvider, JwtProvider>();
            services.AddScoped<IPermissionService, PermissionService>();

            services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

            // HybridCache with Resilient Redis (L2) & In-Memory (L1)
            var redisConnection = configuration.GetConnectionString("Redis");
            if (!string.IsNullOrWhiteSpace(redisConnection))
            {
                var configOptions = ConfigurationOptions.Parse(redisConnection);
                configOptions.AbortOnConnectFail = false;
                configOptions.ConnectTimeout = 1000;
                configOptions.SyncTimeout = 1000;
                configOptions.AsyncTimeout = 1000;

                IConnectionMultiplexer? multiplexer = null;
                try
                {
                    multiplexer = ConnectionMultiplexer.Connect(configOptions);
                    services.AddSingleton(multiplexer);
                }
                catch
                {
                    // Redis server offline at startup; falls back seamlessly to L1 In-Memory
                }

                var redisOptions = new RedisCacheOptions
                {
                    ConfigurationOptions = configOptions,
                    InstanceName = "Marketplace_"
                };

                if (multiplexer is not null)
                {
                    redisOptions.ConnectionMultiplexerFactory = () => Task.FromResult(multiplexer);
                }

                var innerRedisCache = new RedisCache(Options.Create(redisOptions));

                services.AddSingleton<IDistributedCache>(sp =>
                    new ResilientRedisDistributedCache(
                        innerRedisCache,
                        multiplexer,
                        sp.GetService<ILogger<ResilientRedisDistributedCache>>()));
            }

            services.AddHybridCache(options =>
            {
                options.DefaultEntryOptions = new HybridCacheEntryOptions
                {
                    Expiration = TimeSpan.FromDays(14),
                    LocalCacheExpiration = TimeSpan.FromMinutes(30)
                };
            });

            services.AddScoped<ICartService, HybridCartService>();

            // Platform Business Defaults (Commission, Shipping, Currency)
            services.Configure<PlatformOptions>(configuration.GetSection(PlatformOptions.SectionName));

            // Stripe Connect & Payment Services
            services.Configure<StripeSettings>(configuration.GetSection(StripeSettings.SectionName));
            services.AddScoped<IStripeConnectService, StripeConnectService>();

            services.AddMassTransit(config =>
            {
                // 1. Auto-discover all Consumers in Application assembly
                config.AddConsumers(typeof(IAppDbContext).Assembly);

                // 2. Enable EF Core Transactional Outbox (atomically persists events with Order transaction in SQL Server)
                config.AddEntityFrameworkOutbox<AppDbContext>(o =>
                {
                    o.UseSqlServer();
                    o.UseBusOutbox();
                });

                var rabbitHost = configuration["RabbitMq:Host"]?.Trim();
                var useRabbitMq = !string.IsNullOrWhiteSpace(rabbitHost)
                    && !rabbitHost.Equals("InMemory", StringComparison.OrdinalIgnoreCase)
                    && !rabbitHost.Equals("None", StringComparison.OrdinalIgnoreCase)
                    && !rabbitHost.Equals("Disabled", StringComparison.OrdinalIgnoreCase);

                if (useRabbitMq)
                {
                    // 3a. Connect to RabbitMQ (supports hostname or full amqp/amqps CloudAMQP URI)
                    config.UsingRabbitMq((context, cfg) =>
                    {
                        if (Uri.TryCreate(rabbitHost, UriKind.Absolute, out var rabbitUri)
                            && (rabbitUri.Scheme.Equals("amqp", StringComparison.OrdinalIgnoreCase)
                                || rabbitUri.Scheme.Equals("amqps", StringComparison.OrdinalIgnoreCase)))
                        {
                            cfg.Host(rabbitUri);
                        }
                        else
                        {
                            cfg.Host(rabbitHost!, "/", h =>
                            {
                                h.Username(configuration["RabbitMq:Username"] ?? "guest");
                                h.Password(configuration["RabbitMq:Password"] ?? "guest");
                            });
                        }

                        cfg.UseMessageRetry(r => r.Interval(3, TimeSpan.FromSeconds(2)));
                        cfg.ConfigureEndpoints(context);
                    });
                }
                else
                {
                    // 3b. In-Memory Bus fallback for shared IIS hosting (e.g. MonsterASP.NET) while preserving SQL Outbox delivery
                    config.UsingInMemory((context, cfg) =>
                    {
                        cfg.UseMessageRetry(r => r.Interval(3, TimeSpan.FromSeconds(2)));
                        cfg.ConfigureEndpoints(context);
                    });
                }
            });

            return services;
        }
    }
}
