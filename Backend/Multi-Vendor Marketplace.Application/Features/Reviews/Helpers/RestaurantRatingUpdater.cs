using Microsoft.EntityFrameworkCore;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using Multi_Vendor_Marketplace.Domain.Resturants;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Application.Features.Reviews.Helpers
{
    internal static class RestaurantRatingUpdater
    {
        public static async Task RecalculateAsync(
            IAppDbContext context,
            Guid restaurantId,
            Resturant? loadedRestaurant = null,
            int? addedRating = null,
            Guid? excludedReviewId = null,
            (Guid ReviewId, int NewRating)? updatedReview = null,
            CancellationToken cancellationToken = default)
        {
            var restaurant = loadedRestaurant
                ?? await context.Resturants.FirstOrDefaultAsync(r => r.Id == restaurantId, cancellationToken);

            if (restaurant is null)
            {
                return;
            }

            var query = context.Reviews
                .AsNoTracking()
                .Where(r => r.ResturantId == restaurantId);

            if (excludedReviewId.HasValue)
            {
                var excludedId = excludedReviewId.Value;
                query = query.Where(r => r.Id != excludedId);
            }

            if (updatedReview.HasValue)
            {
                var updatedId = updatedReview.Value.ReviewId;
                query = query.Where(r => r.Id != updatedId);
            }

            var stats = await query
                .GroupBy(_ => 1)
                .Select(g => new { Count = g.Count(), Sum = g.Sum(r => r.Rating) })
                .FirstOrDefaultAsync(cancellationToken);

            var count = stats?.Count ?? 0;
            var sum = stats?.Sum ?? 0;

            if (addedRating.HasValue)
            {
                count += 1;
                sum += addedRating.Value;
            }

            if (updatedReview.HasValue)
            {
                count += 1;
                sum += updatedReview.Value.NewRating;
            }

            var average = count > 0 ? Math.Round((decimal)sum / count, 2) : 0m;
            restaurant.UpdateRating(average, count);
        }
    }
}
