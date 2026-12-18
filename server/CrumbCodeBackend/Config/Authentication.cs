using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace CrumbCodeBackend.Config
{
    public static class Authentication
    {
        public const string CookieName = "token";

        public static void AddAuthentication(this IServiceCollection services, IConfiguration configuration)
        {
            var allowedOrigins = (configuration["AllowedOrigins"] ?? "")
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

            services.AddCors(c =>
            {
                c.AddPolicy("allowSpecificOrigin", options =>
                {
                    options
                    .WithOrigins(allowedOrigins)
                    .WithHeaders("Content-Type", "Authorization")
                    .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                    .AllowCredentials();
                });
            });

            var authority = configuration["OIDC:Authority"];
            var clientId = configuration["OIDC:ClientId"];
            var requiredGroup = configuration["OIDC:RequiredGroup"];
            if (string.IsNullOrWhiteSpace(authority) || string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(requiredGroup))
                throw new InvalidOperationException("OIDC:Authority, OIDC:ClientId and OIDC:RequiredGroup must be set");

            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme =
                options.DefaultChallengeScheme =
                options.DefaultForbidScheme =
                options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                // Tokens come from the Authentik provider. Signing keys are fetched from its JWKS.
                options.Authority = authority;
                options.RequireHttpsMetadata = authority.StartsWith("https://", StringComparison.OrdinalIgnoreCase);
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidAudience = clientId,
                    ValidateLifetime = true,
                    RequireExpirationTime = true,
                    RequireSignedTokens = true,
                    ValidateIssuerSigningKey = true,
                    ValidAlgorithms = new[] { SecurityAlgorithms.RsaSha256 },
                    ClockSkew = TimeSpan.FromMinutes(1),
                    NameClaimType = "preferred_username",
                    RoleClaimType = ClaimTypes.Role
                };
                options.Events = new JwtBearerEvents
                {
                    // Browser sessions use the HttpOnly cookie; Authorization header still works for tools.
                    OnMessageReceived = ctx =>
                    {
                        if (string.IsNullOrEmpty(ctx.Token) && ctx.Request.Cookies.TryGetValue(CookieName, out var cookie))
                            ctx.Token = cookie;
                        return Task.CompletedTask;
                    },
                    // Admin only when the SSO user is in the required Authentik group.
                    OnTokenValidated = ctx =>
                    {
                        var inGroup = ctx.Principal?.FindAll("groups")
                            .Any(c => string.Equals(c.Value, requiredGroup, StringComparison.Ordinal)) ?? false;
                        if (inGroup && ctx.Principal?.Identity is ClaimsIdentity id)
                            id.AddClaim(new Claim(ClaimTypes.Role, AppRoles.Admin));
                        return Task.CompletedTask;
                    }
                };
            });
        }
    }
}
