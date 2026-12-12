using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Multi_Vendor_Marketplace.Api.Extensions;
using Multi_Vendor_Marketplace.Api.Models;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Features.Dishes.Commands.CreateDish;
using Multi_Vendor_Marketplace.Application.Features.Dishes.Commands.RemoveDish;
using Multi_Vendor_Marketplace.Application.Features.Dishes.Commands.UpdateDish;
using Multi_Vendor_Marketplace.Application.Features.Dishes.Quries.GetDishesForResturant;
using Multi_Vendor_Marketplace.Application.Features.Orders.Commands.UpdateOrderStatus;
using Multi_Vendor_Marketplace.Application.Features.Orders.Helpers;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Commands.UpdateVendorMedia;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Commands.UpdateVendorSettings;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorOrders;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorRestaurantId;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorSettings;
using Multi_Vendor_Marketplace.Application.Features.Vendor.Queries.GetVendorStats;
using Multi_Vendor_Marketplace.Contracts.Dishes;
using Multi_Vendor_Marketplace.Contracts.Orders;
using Multi_Vendor_Marketplace.Contracts.Vendor;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Api.Controllers
{
    [Route("api/vendor")]
    [Authorize]
    public class VendorController(
        ISender sender,
        IFileStorageService fileStorageService) : ApiController
    {
        [HttpGet("stats")]
        public async Task<IActionResult> GetStats(CancellationToken cancellationToken)
        {
            var query = new GetVendorStatsQuery();
            var result = await sender.Send(query, cancellationToken);

            return result.Match(
                stats => Ok(stats),
                Problem
            );
        }

        [HttpGet("orders")]
        public async Task<IActionResult> GetOrders([FromQuery] string? status = "all", [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 10, CancellationToken cancellationToken = default)
        {
            var query = new GetVendorOrdersQuery(status, pageNumber, pageSize);
            var result = await sender.Send(query, cancellationToken);

            return result.Match(
                orders => Ok(orders),
                Problem
            );
        }

        [HttpPatch("orders/{id:guid}/status")]
        [HttpPut("orders/{id:guid}/status")]
        public async Task<IActionResult> UpdateOrderStatus(Guid id, [FromBody] UpdateOrderStatusByNameRequest request, CancellationToken cancellationToken)
        {
            var parsedStatus = OrderStatusParser.Parse(request.Status);
            if (parsedStatus.IsError)
            {
                return Problem(parsedStatus.Errors);
            }

            var command = new UpdateOrderStatusCommand(id, parsedStatus.Value);
            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                _ => NoContent(),
                Problem
            );
        }

        [HttpGet("settings")]
        public async Task<IActionResult> GetSettings(CancellationToken cancellationToken)
        {
            var query = new GetVendorSettingsQuery();
            var result = await sender.Send(query, cancellationToken);

            return result.Match(
                settings => Ok(settings),
                Problem
            );
        }

        [HttpPut("settings")]
        public async Task<IActionResult> UpdateSettings([FromBody] UpdateVendorSettingsRequest request, CancellationToken cancellationToken)
        {
            var command = new UpdateVendorSettingsCommand(
                request.IsOpen,
                request.MinOrderValue,
                request.DeliveryRadiusKm,
                request.Latitude,
                request.Longitude,
                request.AddressTitle,
                request.LogoUrl,
                request.CoverImageUrl,
                request.Name
            );

            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                settings => Ok(settings),
                Problem
            );
        }

        [HttpPost("media")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadMedia([FromForm] UploadRestaurantMediaFormRequest request, CancellationToken cancellationToken)
        {
            var logoUrl = await request.Logo.SaveIfPresentAsync(fileStorageService, "restaurants/logos", null, cancellationToken);
            var coverUrl = await request.Cover.SaveIfPresentAsync(fileStorageService, "restaurants/covers", null, cancellationToken);

            var result = await sender.Send(new UpdateVendorMediaCommand(logoUrl, coverUrl), cancellationToken);

            return result.Match(
                media => Ok(media),
                Problem
            );
        }

        [HttpGet("dishes")]
        public async Task<IActionResult> GetMyDishes(CancellationToken cancellationToken)
        {
            var restaurantIdResult = await sender.Send(new GetVendorRestaurantIdQuery(), cancellationToken);
            if (restaurantIdResult.IsError)
            {
                return Problem(restaurantIdResult.Errors);
            }

            var query = new GetDishesForResturantQuery(restaurantIdResult.Value);
            var result = await sender.Send(query, cancellationToken);

            return result.Match(
                dishes => Ok(dishes),
                Problem
            );
        }

        [HttpPost("dishes")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> CreateDish([FromForm] CreateDishFormRequest request, CancellationToken cancellationToken)
        {
            var restaurantIdResult = await sender.Send(new GetVendorRestaurantIdQuery(), cancellationToken);
            if (restaurantIdResult.IsError)
            {
                return Problem(restaurantIdResult.Errors);
            }

            var imageUrl = await request.GetUploadFile()
                .SaveIfPresentAsync(fileStorageService, "dishes", request.ImageUrl, cancellationToken);

            var command = new CreateDishCommand(restaurantIdResult.Value, request.Name, request.Description, request.Price, imageUrl);
            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                dish => CreatedAtAction(nameof(GetMyDishes), new { id = dish.Id }, dish),
                Problem
            );
        }

        [HttpPost("dishes")]
        [Consumes("application/json")]
        public async Task<IActionResult> CreateDishJson([FromBody] CreateDishRequest request, CancellationToken cancellationToken)
        {
            var restaurantIdResult = await sender.Send(new GetVendorRestaurantIdQuery(), cancellationToken);
            if (restaurantIdResult.IsError)
            {
                return Problem(restaurantIdResult.Errors);
            }

            var command = new CreateDishCommand(restaurantIdResult.Value, request.Name, request.Description, request.Price, request.ImageUrl);
            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                dish => CreatedAtAction(nameof(GetMyDishes), new { id = dish.Id }, dish),
                Problem
            );
        }

        [HttpPut("dishes/{id:guid}")]
        [HttpPost("dishes/{id:guid}")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UpdateDish(Guid id, [FromForm] UpdateDishFormRequest request, CancellationToken cancellationToken)
        {
            var restaurantIdResult = await sender.Send(new GetVendorRestaurantIdQuery(), cancellationToken);
            if (restaurantIdResult.IsError)
            {
                return Problem(restaurantIdResult.Errors);
            }

            var imageUrl = await request.GetUploadFile()
                .SaveIfPresentAsync(fileStorageService, "dishes", request.ImageUrl, cancellationToken);

            var command = new UpdateDishCommand(restaurantIdResult.Value, id, request.Name, request.Description, request.Price, imageUrl);
            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                _ => Ok(new { message = "Dish updated successfully.", imageUrl }),
                Problem
            );
        }

        [HttpPut("dishes/{id:guid}")]
        [Consumes("application/json")]
        public async Task<IActionResult> UpdateDishJson(Guid id, [FromBody] UpdateDishRequest request, CancellationToken cancellationToken)
        {
            var restaurantIdResult = await sender.Send(new GetVendorRestaurantIdQuery(), cancellationToken);
            if (restaurantIdResult.IsError)
            {
                return Problem(restaurantIdResult.Errors);
            }

            var command = new UpdateDishCommand(restaurantIdResult.Value, id, request.Name, request.Description, request.Price, request.ImageUrl);
            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                _ => Ok(new { message = "Dish updated successfully.", imageUrl = request.ImageUrl }),
                Problem
            );
        }

        [HttpDelete("dishes/{id:guid}")]
        public async Task<IActionResult> DeleteDish(Guid id, CancellationToken cancellationToken)
        {
            var restaurantIdResult = await sender.Send(new GetVendorRestaurantIdQuery(), cancellationToken);
            if (restaurantIdResult.IsError)
            {
                return Problem(restaurantIdResult.Errors);
            }

            var command = new RemoveDishCommand(restaurantIdResult.Value, id);
            var result = await sender.Send(command, cancellationToken);

            return result.Match(
                _ => NoContent(),
                Problem
            );
        }
    }
}
