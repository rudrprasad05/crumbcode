using CrumbCodeBackend.Data;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Mappers;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Requests;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using static CrumbCodeBackend.Models.Requests.CakeTypeRequestObject;

namespace CrumbCodeBackend.Controllers
{
    [Route("api/caketype")]
    [ApiController]
    public class CakeTypeController : ProtectedController
    {
        private readonly ApplicationDbContext _db;

        public CakeTypeController(ApplicationDbContext db, IConfiguration configuration) : base(configuration)
        {
            _db = db;
        }

        [HttpGet("get-all")]
        public async Task<IActionResult> GetAll([FromQuery] CakeQueryObject query)
        {
            var q = _db.CakeTypes.AsQueryable();
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var term = query.Search.Trim();
                q = q.Where(c => c.Name.Contains(term) || c.Description.Contains(term));
            }

            var totalCount = await q.CountAsync();
            var rows = await q
                .OrderBy(c => c.Name)
                .Skip((query.PageNumber - 1) * query.PageSize)
                .Take(query.PageSize)
                .Select(c => new { Type = c, CakeCount = c.Cakes.Count(k => !k.IsDeleted) })
                .ToListAsync();

            var data = rows.Select(r => r.Type.FromModelToDto(r.CakeCount)).ToList();
            var meta = new MetaData { TotalCount = totalCount, PageNumber = query.PageNumber, PageSize = query.PageSize };
            return Ok(ApiResponse<List<CakeTypeDto>>.Ok(data, meta: meta));
        }

        [HttpGet("get-one/{uuid}")]
        public async Task<IActionResult> GetOne([FromRoute] string uuid)
        {
            var type = await _db.CakeTypes.FirstOrDefaultAsync(c => c.UUID == uuid);
            if (type == null)
                return NotFound(ApiResponse<CakeTypeDto>.NotFound());

            var count = await _db.Cakes.CountAsync(c => c.CakeTypeId == type.Id && !c.IsDeleted);
            return Ok(ApiResponse<CakeTypeDto>.Ok(type.FromModelToDto(count)));
        }

        /// <summary>Creates when uuid is empty or unknown, otherwise updates.</summary>
        [HttpPost("upsert")]
        public async Task<IActionResult> Upsert([FromQuery] string? uuid, [FromBody] NewCakeTypeRequest request)
        {
            var name = request.Name.Trim();
            if (name.Length == 0)
                return BadRequest(ApiResponse<CakeTypeDto>.Fail(400, "Name is required"));

            var type = string.IsNullOrEmpty(uuid) ? null : await _db.CakeTypes.FirstOrDefaultAsync(c => c.UUID == uuid);

            var duplicate = await _db.CakeTypes.AnyAsync(c => c.Name == name && (type == null || c.Id != type.Id));
            if (duplicate)
                return Conflict(ApiResponse<CakeTypeDto>.Fail(409, "A category with this name already exists"));

            if (type == null)
            {
                type = new CakeType { CreatedOn = DateTime.UtcNow };
                _db.CakeTypes.Add(type);
            }

            type.Name = name;
            type.Description = request.Description.Trim();
            type.Color = request.Color.Trim();
            type.UpdatedOn = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(ApiResponse<CakeTypeDto>.Ok(type.FromModelToDto()));
        }

        /// <summary>Hard delete. Cakes in this category become uncategorised.</summary>
        [HttpDelete("delete/{uuid}")]
        public async Task<IActionResult> Delete([FromRoute] string uuid)
        {
            var type = await _db.CakeTypes.FirstOrDefaultAsync(c => c.UUID == uuid);
            if (type == null)
                return NotFound(ApiResponse<CakeTypeDto>.NotFound());

            await using var tx = await _db.Database.BeginTransactionAsync();
            await _db.Cakes.Where(c => c.CakeTypeId == type.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(c => c.CakeTypeId, (int?)null));
            _db.CakeTypes.Remove(type);
            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(ApiResponse<CakeTypeDto>.Ok(type.FromModelToDto(), "Category deleted"));
        }
    }
}
