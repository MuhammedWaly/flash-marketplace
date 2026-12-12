using Microsoft.AspNetCore.Http;
using Multi_Vendor_Marketplace.Application.Common.Interfaces;
using System.Threading;
using System.Threading.Tasks;

namespace Multi_Vendor_Marketplace.Api.Extensions
{
    public static class FormFileExtensions
    {
        public static async Task<string?> SaveIfPresentAsync(
            this IFormFile? file,
            IFileStorageService fileStorageService,
            string folder,
            string? fallbackUrl = null,
            CancellationToken cancellationToken = default)
        {
            if (file is null || file.Length <= 0)
            {
                return fallbackUrl;
            }

            using var stream = file.OpenReadStream();
            return await fileStorageService.SaveImageAsync(stream, file.FileName, folder, cancellationToken);
        }
    }
}
