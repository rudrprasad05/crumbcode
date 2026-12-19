using CrumbCodeBackend.Models;
using Microsoft.EntityFrameworkCore;

namespace CrumbCodeBackend.Data
{
    /// <summary>
    /// Idempotent reference-data seeding. Safe on every deploy. The admin lives in Authentik, not here.
    /// </summary>
    public static class DbSeeder
    {
        private static readonly string[] AllergenNames =
        {
            "Gluten", "Crustaceans", "Eggs", "Fish", "Peanuts", "Soybeans", "Milk", "Tree nuts",
            "Celery", "Mustard", "Sesame", "Sulphur dioxide", "Lupin", "Molluscs"
        };

        public static async Task SeedAsync(IServiceProvider services, ILogger logger)
        {
            var db = services.GetRequiredService<ApplicationDbContext>();
            await EnsureReferenceDataAsync(db, logger);
            await EnsureSiteSettingsAsync(db, logger);
        }

        private static async Task EnsureSiteSettingsAsync(ApplicationDbContext db, ILogger logger)
        {
            if (await db.SiteSettings.AnyAsync()) return;

            db.SiteSettings.Add(SiteSettings.CreateDefault());
            await db.SaveChangesAsync();
            logger.LogInformation("Seeded default site settings");
        }

        private static async Task EnsureReferenceDataAsync(ApplicationDbContext db, ILogger logger)
        {
            var have = await db.Allergens.Select(a => a.Name).ToListAsync();
            var missing = AllergenNames.Where(n => !have.Contains(n, StringComparer.OrdinalIgnoreCase)).ToList();
            if (missing.Count == 0) return;

            foreach (var name in missing)
                db.Allergens.Add(new Allergen { Name = name, Description = name, CreatedOn = DateTime.UtcNow, UpdatedOn = DateTime.UtcNow });
            await db.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} allergens", missing.Count);
        }
    }
}
