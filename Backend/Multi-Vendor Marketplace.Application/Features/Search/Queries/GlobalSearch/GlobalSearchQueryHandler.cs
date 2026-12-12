using MediatR;
using Microsoft.EntityFrameworkCore;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Common.Models;
using Multi_Vendor_Marketplace.Application.Common.Utilities;
using Multi_Vendor_Marketplace.Application.Features.Search.Dtos;
using Multi_Vendor_Marketplace.Domain.Common.Result;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Search.Queries.GlobalSearch
{
    public class GlobalSearchQueryHandler(
        IAppDbContext context,
        ICurrentUserService currentUserService) : IRequestHandler<GlobalSearchQuery, Result<GlobalSearchResultDto>>
    {
        public async Task<Result<GlobalSearchResultDto>> Handle(GlobalSearchQuery request, CancellationToken cancellationToken)
        {
            var term = request.Query?.Trim().ToLowerInvariant() ?? string.Empty;
            var pageNumber = request.PageNumber > 0 ? request.PageNumber : 1;
            var pageSize = request.PageSize > 0 ? request.PageSize : 10;

            var (hasLocation, custLat, custLng) = await ResolveCustomerLocationAsync(request, cancellationToken);

            var restaurantsPagedResult = await SearchRestaurantsAsync(
                request, term, hasLocation, custLat, custLng, pageNumber, pageSize, cancellationToken);

            var dishesPagedResult = await SearchDishesAsync(
                request, term, hasLocation, custLat, custLng, pageNumber, pageSize, cancellationToken);

            return new GlobalSearchResultDto(
                request.Query,
                hasLocation,
                restaurantsPagedResult,
                dishesPagedResult
            );
        }

        private async Task<(bool HasLocation, double Lat, double Lng)> ResolveCustomerLocationAsync(
            GlobalSearchQuery request,
            CancellationToken cancellationToken)
        {
            if (request.UserLat.HasValue && request.UserLng.HasValue)
            {
                return (true, request.UserLat.Value, request.UserLng.Value);
            }

            var userId = currentUserService.UserId;
            if (string.IsNullOrWhiteSpace(userId))
            {
                return (false, 0, 0);
            }

            var customer = await context.Customers
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);

            if (customer?.HasDeliveryLocation == true)
            {
                return (true, customer.Latitude!.Value, customer.Longitude!.Value);
            }

            return (false, 0, 0);
        }

        private async Task<PagedResult<RestaurantSearchResultDto>> SearchRestaurantsAsync(
            GlobalSearchQuery request,
            string term,
            bool hasLocation,
            double custLat,
            double custLng,
            int pageNumber,
            int pageSize,
            CancellationToken cancellationToken)
        {
            var activeMerchants = context.Merchants.Where(m => m.IsApproved);
            var restQuery = context.Resturants
                .AsNoTracking()
                .Where(r => !string.IsNullOrWhiteSpace(r.category) && r.category.ToLower() != "string" && activeMerchants.Any(m => m.UserId == r.OwnerId))
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(term))
            {
                restQuery = restQuery.Where(r =>
                    r.Name.ToLower().Contains(term) ||
                    r.Description.ToLower().Contains(term) ||
                    r.category.ToLower().Contains(term));
            }

            if (!string.IsNullOrWhiteSpace(request.Category))
            {
                var catFilter = request.Category.Trim().ToLowerInvariant();
                restQuery = restQuery.Where(r => r.category.ToLower() == catFilter);
            }

            if (request.MinRating.HasValue)
            {
                restQuery = restQuery.Where(r => r.AverageRating >= request.MinRating.Value);
            }

            int totalCount;
            List<Domain.Resturants.Resturant> pagedRestaurants;
            var sortBy = request.SortBy?.ToLowerInvariant();

            if (hasLocation)
            {
                const double earthRadiusKm = 6371.0;
                const double degToRad = Math.PI / 180.0;
                var cosCustLat = Math.Cos(custLat * degToRad);

                var withDistance = restQuery
                    .Select(r => new
                    {
                        Restaurant = r,
                        A = r.Latitude.HasValue && r.Longitude.HasValue
                            ? Math.Pow(Math.Sin(((r.Latitude.Value - custLat) * degToRad) / 2.0), 2)
                              + cosCustLat * Math.Cos(r.Latitude.Value * degToRad)
                              * Math.Pow(Math.Sin(((r.Longitude.Value - custLng) * degToRad) / 2.0), 2)
                            : (double?)null
                    })
                    .Select(x => new
                    {
                        x.Restaurant,
                        DistanceKm = x.A.HasValue
                            ? Math.Round(2.0 * earthRadiusKm * Math.Asin(Math.Sqrt(x.A.Value > 1.0 ? 1.0 : x.A.Value)), 2)
                            : (double?)null
                    });

                if (request.OnlyDeliverable == true)
                {
                    withDistance = withDistance.Where(x => x.DistanceKm.HasValue && x.DistanceKm.Value <= x.Restaurant.DeliveryRadiusKm);
                }

                totalCount = await withDistance.CountAsync(cancellationToken);

                var ordered = sortBy switch
                {
                    "rating" => withDistance
                        .OrderByDescending(x => x.Restaurant.AverageRating)
                        .ThenBy(x => x.Restaurant.Name)
                        .ThenBy(x => x.Restaurant.Id),
                    "name" => withDistance
                        .OrderBy(x => x.Restaurant.Name)
                        .ThenBy(x => x.Restaurant.Id),
                    _ => withDistance
                        .OrderBy(x => x.DistanceKm == null ? 1 : 0)
                        .ThenBy(x => x.DistanceKm)
                        .ThenByDescending(x => x.Restaurant.AverageRating)
                        .ThenBy(x => x.Restaurant.Id)
                };

                pagedRestaurants = await ordered
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .Select(x => x.Restaurant)
                    .ToListAsync(cancellationToken);
            }
            else
            {
                totalCount = await restQuery.CountAsync(cancellationToken);

                var ordered = sortBy switch
                {
                    "rating" => restQuery
                        .OrderByDescending(r => r.AverageRating)
                        .ThenBy(r => r.Name)
                        .ThenBy(r => r.Id),
                    "name" => restQuery
                        .OrderBy(r => r.Name)
                        .ThenBy(r => r.Id),
                    _ => restQuery
                        .OrderByDescending(r => r.AverageRating)
                        .ThenBy(r => r.Id)
                };

                pagedRestaurants = await ordered
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync(cancellationToken);
            }

            var pagedDtos = pagedRestaurants.Select(r =>
            {
                double? distance = null;
                bool canDeliver = false;
                decimal? fee = null;

                if (hasLocation && r.HasLocation)
                {
                    distance = GeoDistanceCalculator.CalculateDistanceKm(custLat, custLng, r.Latitude!.Value, r.Longitude!.Value);
                    canDeliver = distance <= r.DeliveryRadiusKm;
                    fee = GeoDistanceCalculator.CalculateDeliveryFee(distance.Value);
                }

                var statusMsg = !hasLocation
                    ? "حدد موقعك لمعرفة إمكانية التوصيل"
                    : (canDeliver ? $"يوصل إليك ({distance:F1} كم)" : $"خارج نطاق التوصيل ({distance:F1} كم)");

                int? deliveryTimeMinutes = distance.HasValue
                    ? 15 + (int)Math.Ceiling(distance.Value * 3)
                    : 25;

                return new RestaurantSearchResultDto(
                    r.Id,
                    r.Name,
                    r.Description,
                    r.category,
                    r.LogoUrl,
                    r.CoverImageUrl,
                    r.AverageRating,
                    r.ReviewCount,
                    r.HasLocation,
                    distance,
                    r.DeliveryRadiusKm,
                    canDeliver,
                    fee,
                    statusMsg,
                    deliveryTimeMinutes
                );
            }).ToList();

            return new PagedResult<RestaurantSearchResultDto>(pagedDtos, totalCount, pageNumber, pageSize);
        }

        private async Task<PagedResult<DishSearchResultDto>> SearchDishesAsync(
            GlobalSearchQuery request,
            string term,
            bool hasLocation,
            double custLat,
            double custLng,
            int pageNumber,
            int pageSize,
            CancellationToken cancellationToken)
        {
            var activeMerchants = context.Merchants.Where(m => m.IsApproved);
            var dishQuery = context.Dishes
                .AsNoTracking()
                .Where(d => d.Resturant != null && !string.IsNullOrWhiteSpace(d.Resturant.category) && d.Resturant.category.ToLower() != "string" && activeMerchants.Any(m => m.UserId == d.Resturant.OwnerId))
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(term))
            {
                dishQuery = dishQuery.Where(d =>
                    d.Name.ToLower().Contains(term) ||
                    d.description.ToLower().Contains(term));
            }

            if (!string.IsNullOrWhiteSpace(request.Category))
            {
                var catFilter = request.Category.Trim().ToLowerInvariant();
                dishQuery = dishQuery.Where(d => d.Resturant.category.ToLower() == catFilter);
            }

            if (request.MinPrice.HasValue)
            {
                dishQuery = dishQuery.Where(d => d.Price >= request.MinPrice.Value);
            }

            if (request.MaxPrice.HasValue)
            {
                dishQuery = dishQuery.Where(d => d.Price <= request.MaxPrice.Value);
            }

            var dishSortBy = request.SortBy?.ToLowerInvariant();
            var sortByDistance = dishSortBy == "nearest" && hasLocation;

            var projectedDishes = dishQuery.Select(d => new
            {
                d.Id,
                d.Name,
                d.description,
                d.Price,
                d.ResturantId,
                d.ImageUrl,
                RestaurantName = d.Resturant != null ? d.Resturant.Name : string.Empty,
                RestaurantAverageRating = d.Resturant != null ? d.Resturant.AverageRating : 0m,
                RestaurantLat = d.Resturant != null ? d.Resturant.Latitude : null,
                RestaurantLng = d.Resturant != null ? d.Resturant.Longitude : null,
                RestaurantRadius = d.Resturant != null ? d.Resturant.DeliveryRadiusKm : 0.0
            });

            int dishTotalCount;
            List<DishSearchResultDto> dishDtos;
            if (hasLocation)
            {
                const double earthRadiusKm = 6371.0;
                const double degToRad = Math.PI / 180.0;
                var cosCustLat = Math.Cos(custLat * degToRad);

                var dishesWithDistance = projectedDishes
                    .Select(d => new
                    {
                        Item = d,
                        A = d.RestaurantLat.HasValue && d.RestaurantLng.HasValue
                            ? Math.Pow(Math.Sin(((d.RestaurantLat.Value - custLat) * degToRad) / 2.0), 2)
                              + cosCustLat * Math.Cos(d.RestaurantLat.Value * degToRad)
                              * Math.Pow(Math.Sin(((d.RestaurantLng.Value - custLng) * degToRad) / 2.0), 2)
                            : (double?)null
                    })
                    .Select(x => new
                    {
                        x.Item,
                        DistanceKm = x.A.HasValue
                            ? Math.Round(2.0 * earthRadiusKm * Math.Asin(Math.Sqrt(x.A.Value > 1.0 ? 1.0 : x.A.Value)), 2)
                            : (double?)null
                    });

                if (request.OnlyDeliverable == true)
                {
                    dishesWithDistance = dishesWithDistance.Where(
                        x => x.DistanceKm.HasValue && x.DistanceKm.Value <= x.Item.RestaurantRadius);
                }

                dishTotalCount = await dishesWithDistance.CountAsync(cancellationToken);

                var orderedDishes = dishSortBy switch
                {
                    "price_asc" => dishesWithDistance.OrderBy(x => x.Item.Price).ThenBy(x => x.Item.Id),
                    "price_desc" => dishesWithDistance.OrderByDescending(x => x.Item.Price).ThenBy(x => x.Item.Id),
                    "rating" => dishesWithDistance.OrderByDescending(x => x.Item.RestaurantAverageRating).ThenBy(x => x.Item.Id),
                    "nearest" => dishesWithDistance.OrderBy(x => x.DistanceKm == null ? 1 : 0).ThenBy(x => x.DistanceKm).ThenBy(x => x.Item.Id),
                    _ => dishesWithDistance.OrderBy(x => x.Item.Name).ThenBy(x => x.Item.Id)
                };

                var pagedItems = await orderedDishes
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync(cancellationToken);

                dishDtos = pagedItems.Select(x =>
                {
                    var d = x.Item;
                    double? distance = null;
                    bool canDeliver = false;

                    if (d.RestaurantLat.HasValue && d.RestaurantLng.HasValue)
                    {
                        distance = GeoDistanceCalculator.CalculateDistanceKm(custLat, custLng, d.RestaurantLat.Value, d.RestaurantLng.Value);
                        canDeliver = distance <= d.RestaurantRadius;
                    }

                    return new DishSearchResultDto(
                        d.Id,
                        d.Name,
                        d.description,
                        d.Price,
                        d.ResturantId,
                        d.RestaurantName,
                        d.RestaurantAverageRating,
                        canDeliver,
                        distance,
                        d.ImageUrl
                    );
                }).ToList();
            }
            else
            {
                dishTotalCount = await projectedDishes.CountAsync(cancellationToken);

                var pagedItems = await (dishSortBy switch
                {
                    "price_asc" => projectedDishes.OrderBy(d => d.Price),
                    "price_desc" => projectedDishes.OrderByDescending(d => d.Price),
                    "rating" => projectedDishes.OrderByDescending(d => d.RestaurantAverageRating),
                    _ => projectedDishes.OrderBy(d => d.Name)
                })
                .ThenBy(d => d.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

                dishDtos = pagedItems.Select(d => new DishSearchResultDto(
                    d.Id,
                    d.Name,
                    d.description,
                    d.Price,
                    d.ResturantId,
                    d.RestaurantName,
                    d.RestaurantAverageRating,
                    false,
                    null,
                    d.ImageUrl
                )).ToList();
            }

            return new PagedResult<DishSearchResultDto>(dishDtos, dishTotalCount, pageNumber, pageSize);
        }
    }
}
