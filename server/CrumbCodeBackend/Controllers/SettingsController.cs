using CrumbCodeBackend.Data;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrumbCodeBackend.Controllers
{
    /// <summary>Admin editor for the single SiteSettings row. The public read is api/site/settings.</summary>
    [Route("api/settings")]
    public class SettingsController : ProtectedController
    {
        private readonly ApplicationDbContext _db;

        public SettingsController(ApplicationDbContext db, IConfiguration configuration) : base(configuration)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> Get()
        {
            var settings = await GetOrCreateAsync(_db);
            return Ok(ApiResponse<SiteSettingsDto>.Ok(SiteSettingsDto.From(settings)));
        }

        [HttpPut]
        public async Task<IActionResult> Update([FromBody] SiteSettingsDto request)
        {
            var settings = await GetOrCreateAsync(_db);
            request.ApplyTo(settings);
            await _db.SaveChangesAsync();
            return Ok(ApiResponse<SiteSettingsDto>.Ok(SiteSettingsDto.From(settings), "Settings saved"));
        }

        internal static async Task<SiteSettings> GetOrCreateAsync(ApplicationDbContext db)
        {
            var settings = await db.SiteSettings.OrderBy(s => s.Id).FirstOrDefaultAsync();
            if (settings != null) return settings;

            settings = SiteSettings.CreateDefault();
            db.SiteSettings.Add(settings);
            await db.SaveChangesAsync();
            return settings;
        }
    }
}
