using CrumbCodeBackend.Data;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrumbCodeBackend.Controllers
{
    [Route("api/allergen")]
    public class AllergenController : ProtectedController
    {
        private readonly ApplicationDbContext _db;

        public AllergenController(ApplicationDbContext db, IConfiguration configuration) : base(configuration)
        {
            _db = db;
        }

        [HttpGet("get-all")]
        public async Task<IActionResult> GetAll()
        {
            var list = await _db.Allergens
                .OrderBy(a => a.Name)
                .Select(a => new { Allergen = a, CakeCount = a.Cakes.Count(c => !c.IsDeleted) })
                .ToListAsync();

            return Ok(ApiResponse<List<AllergenDto>>.Ok(list.Select(x => AllergenDto.From(x.Allergen, x.CakeCount)).ToList()));
        }

        /// <summary>Creates when uuid is empty or unknown, otherwise updates.</summary>
        [HttpPost("upsert")]
        public async Task<IActionResult> Upsert([FromQuery] string? uuid, [FromBody] AllergenRequest request)
        {
            var name = request.Name.Trim();
            var allergen = string.IsNullOrEmpty(uuid) ? null : await _db.Allergens.FirstOrDefaultAsync(a => a.UUID == uuid);

            var duplicate = await _db.Allergens.AnyAsync(a => a.Name == name && (allergen == null || a.Id != allergen.Id));
            if (duplicate)
                return Conflict(ApiResponse<AllergenDto>.Fail(409, "An allergen with this name already exists"));

            if (allergen == null)
            {
                allergen = new Allergen { CreatedOn = DateTime.UtcNow };
                _db.Allergens.Add(allergen);
            }

            allergen.Name = name;
            allergen.Description = request.Description.Trim();
            allergen.UpdatedOn = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(ApiResponse<AllergenDto>.Ok(AllergenDto.From(allergen)));
        }

        /// <summary>Hard delete. Removes the allergen from every cake that lists it.</summary>
        [HttpDelete("delete/{uuid}")]
        public async Task<IActionResult> Delete([FromRoute] string uuid)
        {
            var allergen = await _db.Allergens.FirstOrDefaultAsync(a => a.UUID == uuid);
            if (allergen == null)
                return NotFound(ApiResponse<AllergenDto>.NotFound());

            _db.Allergens.Remove(allergen);
            await _db.SaveChangesAsync();
            return Ok(ApiResponse<AllergenDto>.Ok(AllergenDto.From(allergen), "Allergen deleted"));
        }
    }
}
