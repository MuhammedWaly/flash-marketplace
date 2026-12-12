using MediatR;
using Microsoft.EntityFrameworkCore;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Application.Common.Models;
using Multi_Vendor_Marketplace.Application.Features.Resturants.Dtos;
using Multi_Vendor_Marketplace.Application.Features.Resturants.Mappers;
using Multi_Vendor_Marketplace.Domain.Common.Result;


namespace Multi_Vendor_Marketplace.Application.Features.Resturants.Quries.GetResturants
{
    public class GetResturantsHandler(
        IAppDbContext context,
        ICurrentUserService currentUserService) : IRequestHandler<GetResturantsQuery, Result<PagedResult<ResturantDto>>>
    {
        private readonly IAppDbContext _context = context;
        private readonly ICurrentUserService _currentUserService = currentUserService;

        public async Task<Result<PagedResult<ResturantDto>>> Handle(GetResturantsQuery query, CancellationToken cancellationToken)
        {
            var pageNumber = query.PageNumber > 0 ? query.PageNumber : 1;
            var pageSize = query.PageSize > 0 ? query.PageSize : 10;

            double? custLat = query.UserLat;
            double? custLng = query.UserLng;

            if (!custLat.HasValue && !string.IsNullOrWhiteSpace(_currentUserService.UserId))
            {
                var customer = await _context.Customers
                    .AsNoTracking()
                    .FirstOrDefaultAsync(c => c.UserId == _currentUserService.UserId, cancellationToken);

                if (customer != null && customer.Latitude.HasValue && customer.Longitude.HasValue)
                {
                    custLat = customer.Latitude.Value;
                    custLng = customer.Longitude.Value;
                }
            }

            var activeMerchants = _context.Merchants.Where(m => m.IsApproved);

            var queryable = _context.Resturants
                .AsNoTracking()
                .Where(r => !string.IsNullOrWhiteSpace(r.category) && r.category.ToLower() != "string" && activeMerchants.Any(m => m.UserId == r.OwnerId))
                .AsQueryable();
             
            if (!string.IsNullOrWhiteSpace(query.Category))
            {
                var catFilter = query.Category.Trim().ToLower();
                queryable = queryable.Where(r => r.category.ToLower() == catFilter);
            }

            bool hasLocation = custLat.HasValue && custLng.HasValue;

            int totalCount;
            List<Domain.Resturants.Resturant> pagedRestaurants;

            if (hasLocation)
            {
                const double earthRadiusKm = 6371.0;
                const double degToRad = Math.PI / 180.0;
                var userLat = custLat!.Value;
                var userLng = custLng!.Value;
                var cosUserLat = Math.Cos(userLat * degToRad);

                // Compute Haversine distance in SQL so filtering, sorting, and pagination happen in the database
                var withDistance = queryable
                    .Select(r => new
                    {
                        Restaurant = r,
                        A = r.Latitude.HasValue && r.Longitude.HasValue
                            ? Math.Pow(Math.Sin(((r.Latitude.Value - userLat) * degToRad) / 2.0), 2)
                              + cosUserLat * Math.Cos(r.Latitude.Value * degToRad)
                              * Math.Pow(Math.Sin(((r.Longitude.Value - userLng) * degToRad) / 2.0), 2)
                            : (double?)null
                    })
                    .Select(x => new
                    {
                        x.Restaurant,
                        DistanceKm = x.A.HasValue
                            ? Math.Round(2.0 * earthRadiusKm * Math.Asin(Math.Sqrt(x.A.Value > 1.0 ? 1.0 : x.A.Value)), 2)
                            : (double?)null
                    });

                // Filter by deliverability if requested (matches ResturantMapper: restaurants without coordinates default to deliverable)
                if (query.OnlyDeliverable == true)
                {
                    withDistance = withDistance.Where(x => !x.DistanceKm.HasValue || x.DistanceKm.Value <= x.Restaurant.DeliveryRadiusKm);
                }

                totalCount = await withDistance.CountAsync(cancellationToken);

                var sortBy = query.SortBy?.Trim().ToLowerInvariant();
                var orderedQuery = sortBy switch
                {
                    "rating" => withDistance
                        .OrderByDescending(x => x.Restaurant.AverageRating)
                        .ThenBy(x => x.DistanceKm == null ? 1 : 0)
                        .ThenBy(x => x.DistanceKm)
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

                pagedRestaurants = await orderedQuery
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .Select(x => x.Restaurant)
                    .ToListAsync(cancellationToken);
            }
            else
            {
                // When no location is provided, order by rating and paginate in DB
                totalCount = await queryable.CountAsync(cancellationToken);

                pagedRestaurants = await queryable
                    .OrderByDescending(r => r.AverageRating)
                    .ThenBy(r => r.Id)
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync(cancellationToken);
            }

            var pagedDtos = pagedRestaurants.ToDto(custLat, custLng);

            // Load Dishes and Stripe enabled status ONLY for the restaurants on the current page
            var pagedRestaurantIds = pagedDtos.Select(r => r.Id).ToList();
            var dishesByRestaurant = (await _context.Dishes
                .AsNoTracking()
                .Where(d => pagedRestaurantIds.Contains(d.ResturantId))
                .ToListAsync(cancellationToken))
                .GroupBy(d => d.ResturantId)
                .ToDictionary(g => g.Key, g => g.ToDto());

            var ownerIds = pagedDtos.Select(r => r.OwnerId).Distinct().ToList();
            var enabledOwners = await _context.Merchants
                .AsNoTracking()
                .Where(m => ownerIds.Contains(m.UserId) && !string.IsNullOrWhiteSpace(m.StripeAccountId) && m.IsStripeChargesEnabled)
                .Select(m => m.UserId)
                .ToListAsync(cancellationToken);

            foreach (var dto in pagedDtos)
            {
                dto.Dishes = dishesByRestaurant.TryGetValue(dto.Id, out var dishes) ? dishes : [];
                dto.HasStripeEnabled = enabledOwners.Contains(dto.OwnerId);
            }

            return new PagedResult<ResturantDto>(pagedDtos, totalCount, pageNumber, pageSize);
        }
    }
}
