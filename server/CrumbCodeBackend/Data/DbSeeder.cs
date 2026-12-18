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
            await EnsureReferenceDataAsync(services.GetRequiredService<ApplicationDbContext>(), logger);
        }

        private static async Task EnsureReferenceDataAsync(ApplicationDbContext db, ILogger logger)
        {
            var have = await db.Allergens.Select(a => a.Name).ToListAsync();
            var missing = AllergenNames.Where(n => !have.Contains(n, StringComparer.OrdinalIgnoreCase)).ToList();
            if (missing.Count == 0) return;

            foreach (var name in missing)
                db.Allergens.Add(new Allergen { Name = name, Description = name });
            await db.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} allergens", missing.Count);
        }
    }
}
