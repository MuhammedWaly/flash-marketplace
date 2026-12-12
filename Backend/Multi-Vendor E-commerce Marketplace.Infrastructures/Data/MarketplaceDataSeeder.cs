using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Multi_Vendor_Marketplace.Domain.Common;
using Multi_Vendor_Marketplace.Domain.Customer;
using Multi_Vendor_Marketplace.Domain.Dishes;
using Multi_Vendor_Marketplace.Domain.Merchant;
using Multi_Vendor_Marketplace.Domain.Order;
using Multi_Vendor_Marketplace.Domain.OrderItem;
using Multi_Vendor_Marketplace.Domain.Resturants;
using Multi_Vendor_Marketplace.Domain.Review;
using Multi_Vendor_Marketplace.Domain.Users;
using Multi_Vendor_Marketplace.Infrastructures.Authentication;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Infrastructures.Data
{
    public static partial class MarketplaceDataSeeder
    {
        public static async Task SeedDemoDataAsync(
            IServiceProvider serviceProvider,
            IConfiguration? configuration = null,
            IHostEnvironment? environment = null)
        {
            var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var userManager = serviceProvider.GetRequiredService<UserManager<User>>();
            var context = serviceProvider.GetRequiredService<AppDbContext>();

            var autoMigrate = configuration?.GetValue<bool?>("Database:AutoMigrate") ?? true;
            if (autoMigrate)
            {
                // 0. Automatically migrate if database was dropped/fresh
                await context.Database.MigrateAsync();
            }

            // 1. Ensure Roles and Claims are seeded
            await IdentityDataSeeder.SeedRolesAndPermissionsAsync(roleManager, userManager);

            var isDevelopment = environment?.IsDevelopment() ?? true;
            var seedDemoData = configuration?.GetValue<bool?>("Database:SeedDemoData") ?? isDevelopment;
            var adminEmail = string.IsNullOrWhiteSpace(configuration?["Database:AdminEmail"])
                ? "admin@marketplace.com"
                : configuration!["Database:AdminEmail"]!.Trim();
            var configuredAdminPassword = configuration?["Database:AdminPassword"];

            // Helper to get or create users
            async Task<User> EnsureUserAsync(string email, string password, string role, string phone)
            {
                var user = await userManager.FindByEmailAsync(email);
                if (user is null)
                {
                    user = new User
                    {
                        UserName = email,
                        Email = email,
                        PhoneNumber = phone,
                        EmailConfirmed = true
                    };
                    var result = await userManager.CreateAsync(user, password);
                    if (!result.Succeeded)
                    {
                        throw new Exception($"Failed to create user {email}: {string.Join(", ", result.Errors.Select(e => e.Description))}");
                    }
                    await userManager.AddToRoleAsync(user, role);
                }
                return user;
            }

            if (!string.IsNullOrWhiteSpace(configuredAdminPassword))
            {
                await EnsureUserAsync(adminEmail, configuredAdminPassword, Roles.Admin, "01000000000");
            }

            if (!seedDemoData)
            {
                return;
            }

            // 2. Check if demo data is already seeded
            if (await context.Resturants.AnyAsync())
            {
                return; // Already populated, preserve existing orders and balances
            }

            // -------------------------------------------------------------
            // 3. Seed Admin Account (Demo fallback password if not overridden)
            // -------------------------------------------------------------
            var demoAdminPassword = !string.IsNullOrWhiteSpace(configuredAdminPassword)
                ? configuredAdminPassword
                : "Admin@123456Password!";
            await EnsureUserAsync(adminEmail, demoAdminPassword, Roles.Admin, "01000000000");

            // -------------------------------------------------------------
            // 4. Seed Demo Customers (8 Customers across Greater Cairo)
            // -------------------------------------------------------------
            var customerSeedConfigs = GetCustomerSeedConfigs();

            var customerEntities = new List<Customer>();
            foreach (var cfg in customerSeedConfigs)
            {
                var user = await EnsureUserAsync(cfg.Email, "Customer@123456Password!", Roles.Customer, cfg.Phone);
                var existingCustomer = await context.Customers.FirstOrDefaultAsync(c => c.Email == cfg.Email);
                if (existingCustomer is null)
                {
                    var customer = Customer.Create(Guid.NewGuid(), cfg.First, cfg.Last, cfg.Email, cfg.Phone, user.Id).Value;
                    customer.SetDeliveryLocation(cfg.Lat, cfg.Lng, cfg.Addr);
                    customerEntities.Add(customer);
                    context.Customers.Add(customer);
                }
                else
                {
                    customerEntities.Add(existingCustomer);
                }
            }
            await context.SaveChangesAsync();

            // -------------------------------------------------------------
            // 5. 40 Generic Restaurants (5 Restaurants per Category x 8 Categories)
            // -------------------------------------------------------------
            var restaurantDefinitions = GetRestaurantDefinitions();

            // -------------------------------------------------------------
            // Comment pools for weighted reviews
            // -------------------------------------------------------------
            var (comments5Stars, comments4Stars, comments3Stars) = GetCommentArrays();

            var rnd = new Random(1024);
            var orderCounter = 1;

            // Iterate over all 40 restaurant definitions
            foreach (var def in restaurantDefinitions)
            {
                var vendorUser = await EnsureUserAsync(def.VendorEmail, "Vendor@123456Password!", Roles.ResturantOwner, def.Phone);

                var merchantResult = Merchant.Create(
                    Guid.NewGuid(), def.Name, def.VendorName, def.VendorEmail, def.Phone, vendorUser.Id,
                    commissionRate: 12.0m, description: def.Description, logoUrl: def.LogoUrl
                );
                var merchant = merchantResult.Value;
                merchant.Approve();
                context.Merchants.Add(merchant);

                var restId = Guid.NewGuid();
                var restResult = Resturant.Create(
                    restId, def.Name, def.Description, def.Category, def.LogoUrl, def.CoverUrl, def.Phone, vendorUser.Id
                );
                var rest = restResult.Value;
                rest.SetLocation(def.Lat, def.Lng, def.Address, def.RadiusKm);
                rest.SetOperatingSettings(isOpen: true, minOrderValue: def.MinOrder);
                context.Resturants.Add(rest);

                // Add Dishes
                var createdDishes = new List<Dish>();
                foreach (var (dishName, dishDesc, price, img) in def.Dishes)
                {
                    var dish = Dish.Create(Guid.NewGuid(), dishName, dishDesc, price, restId, img).Value;
                    createdDishes.Add(dish);
                    context.Dishes.Add(dish);
                }

                // -------------------------------------------------------------
                // Generate Randomized Reviews & Completed Orders for this restaurant
                // -------------------------------------------------------------
                var reviewCount = rnd.Next(4, 8); // 4 to 7 reviews per restaurant
                var ratingsForRest = new List<int>();

                for (int i = 0; i < reviewCount; i++)
                {
                    var cust = customerEntities[rnd.Next(customerEntities.Count)];
                    var ordId = Guid.NewGuid();
                    var primaryDish = createdDishes[rnd.Next(createdDishes.Count)];

                    // Weighted random rating: 65% 5 stars, 25% 4 stars, 10% 3 stars
                    var roll = rnd.Next(100);
                    int starRating;
                    string comment;

                    if (roll < 65)
                    {
                        starRating = 5;
                        comment = comments5Stars[rnd.Next(comments5Stars.Length)];
                    }
                    else if (roll < 90)
                    {
                        starRating = 4;
                        comment = comments4Stars[rnd.Next(comments4Stars.Length)];
                    }
                    else
                    {
                        starRating = 3;
                        comment = comments3Stars[rnd.Next(comments3Stars.Length)];
                    }

                    ratingsForRest.Add(starRating);

                    // Delivered order backing the verified review
                    var orderNumber = $"ORD-202611-{orderCounter++:D4}";
                    var shippingFee = rnd.Next(15, 25);
                    var order = Order.Create(
                        ordId, orderNumber, cust.Id, restId, primaryDish.Price, shippingFee,
                        cust.DeliveryAddressTitle ?? def.Address, rnd.Next(2) == 0 ? "CashOnDelivery" : "CreditCard"
                    ).Value;

                    order.UpdateStatus(OrderStatus.Delivered);
                    order.UpdatePaymentStatus(PaymentStatus.Paid);
                    context.Orders.Add(order);

                    var orderItem = OrderItem.Create(
                        Guid.NewGuid(), ordId, primaryDish.Id, merchant.Id, primaryDish.Name, primaryDish.Price, 1, 12.0m
                    ).Value;
                    context.OrderItems.Add(orderItem);
                    merchant.AdjustBalance(orderItem.MerchantEarnings);

                    var review = Review.Create(
                        Guid.NewGuid(), restId, null, cust.Id, ordId, starRating, comment, isVerifiedPurchase: true
                    ).Value;
                    context.Reviews.Add(review);
                }

                // Update restaurant aggregated rating
                var avg = Math.Round((decimal)ratingsForRest.Average(), 1);
                rest.UpdateRating(avg, ratingsForRest.Count);
            }

            // -------------------------------------------------------------
            // Seed a live in-progress order for vendor1 (Dashboard Testing)
            // -------------------------------------------------------------
            var firstRest = await context.Resturants.FirstOrDefaultAsync(r => r.Name == "مطعم ساندوتشات وسناكس");
            var firstMerchant = await context.Merchants.FirstOrDefaultAsync(m => m.StoreName == "مطعم ساندوتشات وسناكس");
            var firstDish = await context.Dishes.FirstOrDefaultAsync(d => d.ResturantId == firstRest!.Id);
            var testCustomer = customerEntities[0]; // Ahmed

            if (firstRest != null && firstMerchant != null && firstDish != null)
            {
                var liveOrdId = Guid.NewGuid();
                var liveOrder = Order.Create(
                    liveOrdId, "ORD-202611-LIVE", testCustomer.Id, firstRest.Id, firstDish.Price, 15.00m,
                    testCustomer.DeliveryAddressTitle ?? "الدقي", "CashOnDelivery"
                ).Value;
                liveOrder.UpdateStatus(OrderStatus.Processing);
                context.Orders.Add(liveOrder);

                var liveOrderItem = OrderItem.Create(
                    Guid.NewGuid(), liveOrdId, firstDish.Id, firstMerchant.Id, firstDish.Name, firstDish.Price, 2, 10.0m
                ).Value;
                context.OrderItems.Add(liveOrderItem);
            }

            // Final Save
            await context.SaveChangesAsync();
        }
    }
}
