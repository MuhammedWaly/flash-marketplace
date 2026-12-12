using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Multi_Vendor_Marketplace.Api.Extensions
{
    public static class CorsExtensions
    {
        public const string PolicyName = "AllowFrontend";

        public static IServiceCollection AddAppCors(
            this IServiceCollection services,
            IConfiguration configuration,
            IWebHostEnvironment environment)
        {
            var rawEntries = new List<string>();

            var arrayOrigins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
            if (arrayOrigins is { Length: > 0 })
            {
                rawEntries.AddRange(arrayOrigins);
            }

            var scalarOrigins = configuration["Cors:AllowedOrigins"];
            if (!string.IsNullOrWhiteSpace(scalarOrigins))
            {
                rawEntries.AddRange(scalarOrigins.Split([',', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
            }

            var frontendBaseUrl = configuration["Stripe:FrontendBaseUrl"];
            if (!string.IsNullOrWhiteSpace(frontendBaseUrl))
            {
                rawEntries.Add(frontendBaseUrl);
            }

            if (environment.IsDevelopment())
            {
                rawEntries.Add("http://localhost:5173");
                rawEntries.Add("http://127.0.0.1:5173");
            }

            var exactOrigins = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var wildcardOrigins = new List<(string Scheme, string HostPrefix, string HostSuffix)>();

            foreach (var entry in rawEntries)
            {
                var normalized = NormalizeOrigin(entry);
                if (string.IsNullOrWhiteSpace(normalized))
                {
                    continue;
                }

                if (normalized.Contains('*'))
                {
                    if (TryParseWildcardOrigin(normalized, out var wildcard))
                    {
                        wildcardOrigins.Add(wildcard);
                    }
                }
                else
                {
                    exactOrigins.Add(normalized);
                }
            }

            services.AddCors(options =>
            {
                options.AddPolicy(PolicyName, policy =>
                {
                    policy.SetIsOriginAllowed(origin => IsOriginPermitted(origin, exactOrigins, wildcardOrigins))
                          .AllowAnyHeader()
                          .AllowAnyMethod()
                          .AllowCredentials()
                          .WithExposedHeaders("Retry-After", "Content-Disposition", "X-Pagination");
                });
            });

            return services;
        }

        public static IApplicationBuilder UseAppCors(this IApplicationBuilder app)
        {
            return app.UseCors(PolicyName);
        }

        private static string? NormalizeOrigin(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }

            var trimmed = value.Trim().TrimEnd('/');
            if (trimmed.Contains('*'))
            {
                return trimmed;
            }

            if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)
                && (uri.Scheme.Equals(Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase)
                    || uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase)))
            {
                return uri.GetLeftPart(UriPartial.Authority);
            }

            return null;
        }

        private static bool TryParseWildcardOrigin(
            string pattern,
            out (string Scheme, string HostPrefix, string HostSuffix) result)
        {
            result = default;
            var schemeSep = pattern.IndexOf("://", StringComparison.Ordinal);
            if (schemeSep <= 0)
            {
                return false;
            }

            var scheme = pattern[..schemeSep];
            var hostPattern = pattern[(schemeSep + 3)..];
            var starIdx = hostPattern.IndexOf('*');
            if (starIdx < 0 || hostPattern.IndexOf('*', starIdx + 1) >= 0)
            {
                return false;
            }

            var prefix = hostPattern[..starIdx];
            var suffix = hostPattern[(starIdx + 1)..];
            if (string.IsNullOrWhiteSpace(suffix) || !suffix.Contains('.'))
            {
                return false;
            }

            result = (scheme, prefix, suffix);
            return true;
        }

        private static bool IsOriginPermitted(
            string? origin,
            HashSet<string> exactOrigins,
            List<(string Scheme, string HostPrefix, string HostSuffix)> wildcardOrigins)
        {
            if (string.IsNullOrWhiteSpace(origin))
            {
                return false;
            }

            var normalized = origin.Trim().TrimEnd('/');
            if (exactOrigins.Contains(normalized))
            {
                return true;
            }

            if (wildcardOrigins.Count == 0 || !Uri.TryCreate(normalized, UriKind.Absolute, out var uri))
            {
                return false;
            }

            foreach (var (scheme, prefix, suffix) in wildcardOrigins)
            {
                if (!uri.Scheme.Equals(scheme, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (uri.Host.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)
                    && uri.Host.EndsWith(suffix, StringComparison.OrdinalIgnoreCase)
                    && uri.Host.Length >= prefix.Length + suffix.Length)
                {
                    return true;
                }
            }

            return false;
        }
    }
}
