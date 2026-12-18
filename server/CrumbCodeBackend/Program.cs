using System.Threading.RateLimiting;
using Amazon;
using Amazon.S3;
using AspNetCore.Swagger.Themes;
using CrumbCodeBackend.Config;
using CrumbCodeBackend.Data;
using CrumbCodeBackend.Interfaces;
using CrumbCodeBackend.Middleware;
using CrumbCodeBackend.Repository;
using CrumbCodeBackend.Service;
using DotNetEnv;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;

Env.Load();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerServices();
builder.Services.AddDatabaseContext(builder.Configuration);
builder.Services.AddAuthentication(builder.Configuration);
builder.Services.AddAuthorization();
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

// Uploads: hard cap well above the 10 MB image limit enforced in UploadValidator.
const long maxBody = 12 * 1024 * 1024;
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = maxBody);
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = maxBody);

// Behind Caddy: trust X-Forwarded-* so client IP (rate limiting, logs) and scheme are right.
// Safe because the API port is only reachable on loopback / the docker network.
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    o.KnownNetworks.Clear();
    o.KnownProxies.Clear();
    o.ForwardLimit = 1;
});

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    static RateLimitPartition<string> PerIp(HttpContext ctx, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window, QueueLimit = 0 });

    o.AddPolicy("contact", ctx => PerIp(ctx, 5, TimeSpan.FromMinutes(10)));
});

builder.Services.AddSingleton<IAuthorizationMiddlewareResultHandler, CustomAuthorizationMiddlewareResultHandler>();

// S3. On real AWS leave AWS_S3:ServiceURL unset (region + virtual-hosted style, the form
// next.config expects). Set it only for S3-compatible stores such as MinIO.
// Credentials fall back to the default chain (EC2 instance role) when keys are not set.
builder.Services.AddSingleton<IAmazonS3>(sp => S3ClientFactory.Create(
    sp.GetRequiredService<IConfiguration>().GetSection("AWS_S3"), forPublicUrls: false));
builder.Services.AddSingleton<IAmazonS3Service>(sp => new AmazonS3Service(
    sp.GetRequiredService<IAmazonS3>(),
    S3ClientFactory.Create(sp.GetRequiredService<IConfiguration>().GetSection("AWS_S3"), forPublicUrls: true),
    sp.GetRequiredService<IConfiguration>(),
    sp.GetRequiredService<ILogger<AmazonS3Service>>()));

builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<ICakeRepository, CakeRepository>();
builder.Services.AddScoped<IMediaRepository, MediaRepository>();
builder.Services.AddScoped<ICakeTypeRepository, CakeTypeRepository>();
builder.Services.AddScoped<ISocialMediaRepository, SocialMediaRepository>();
builder.Services.AddScoped<IContactMessageRepository, ContactMessageRepository>();
builder.Services.AddScoped<IDashboardRepository, DashboardRepository>();
builder.WebHost.UseUrls(builder.Configuration["Backend:Url"] ?? "http://+:5080");

var app = builder.Build();

var migrate = args.Contains("--migrate", StringComparer.OrdinalIgnoreCase);
var seed = migrate || args.Contains("--seed", StringComparer.OrdinalIgnoreCase);
if (migrate || seed)
{
    using var scope = app.Services.CreateScope();
    if (migrate)
    {
        await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.MigrateAsync();
        Console.WriteLine("Database migrations applied.");
    }
    await DbSeeder.SeedAsync(scope.ServiceProvider, scope.ServiceProvider.GetRequiredService<ILogger<Program>>());
    Console.WriteLine("Seed complete.");
    return;
}

app.UseForwardedHeaders();
app.UseMiddleware<ApiResponseMiddleware>();
app.UseMiddleware<SecurityHeadersMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(Style.Dark);
}

app.UseCors("allowSpecificOrigin");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<LoggingMiddleware>();
app.MapControllers();

// Liveness + DB check, used by the deploy script and uptime monitors.
app.MapGet("/health", async (ApplicationDbContext db) =>
    await db.Database.CanConnectAsync()
        ? Results.Ok(new { status = "ok" })
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable))
    .AllowAnonymous();

app.Run();
