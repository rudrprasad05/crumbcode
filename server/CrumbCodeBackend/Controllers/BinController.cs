using CrumbCodeBackend.Data;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Interfaces;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Requests;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrumbCodeBackend.Controllers
{
    /// <summary>
    /// Recycle bin for soft-deleted content. Restore clears IsDeleted; purge removes the row for good
    /// (and the S3 object for media).
    /// </summary>
    [Route("api/bin")]
    public class BinController : ProtectedController
    {
        private static readonly string[] Types = ["cake", "media", "social", "message"];

        private readonly ApplicationDbContext _db;
        private readonly IAmazonS3Service _s3;
        private readonly ILogger<BinController> _logger;

        public BinController(ApplicationDbContext db, IAmazonS3Service s3, ILogger<BinController> logger, IConfiguration configuration)
            : base(configuration)
        {
            _db = db;
            _s3 = s3;
            _logger = logger;
        }

        [HttpGet("{type}")]
        public async Task<IActionResult> List([FromRoute] string type, [FromQuery] CakeQueryObject query)
        {
            IQueryable<BinItemDto>? items = type switch
            {
                "cake" => _db.Cakes.Where(x => x.IsDeleted).Select(x => new BinItemDto
                    { UUID = x.UUID, Type = type, Title = x.Name, Subtitle = x.CakeType != null ? x.CakeType.Name : null, DeletedOn = x.UpdatedOn }),
                "media" => _db.Medias.Where(x => x.IsDeleted).Select(x => new BinItemDto
                    { UUID = x.UUID, Type = type, Title = x.FileName, Subtitle = x.ContentType, DeletedOn = x.UpdatedOn }),
                "social" => _db.SocialMedias.Where(x => x.IsDeleted).Select(x => new BinItemDto
                    { UUID = x.UUID, Type = type, Title = x.Name, Subtitle = x.Url, DeletedOn = x.UpdatedOn }),
                "message" => _db.ContactMessages.Where(x => x.IsDeleted).Select(x => new BinItemDto
                    { UUID = x.UUID, Type = type, Title = x.Name, Subtitle = x.Email, DeletedOn = x.UpdatedOn }),
                _ => null,
            };
            if (items == null) return UnknownType();

            var total = await items.CountAsync();
            var data = await items
                .OrderByDescending(x => x.DeletedOn)
                .Skip((query.PageNumber - 1) * query.PageSize)
                .Take(query.PageSize)
                .ToListAsync();

            return Ok(ApiResponse<List<BinItemDto>>.Ok(data, meta: new MetaData
            {
                TotalCount = total,
                PageNumber = query.PageNumber,
                PageSize = query.PageSize,
            }));
        }

        [HttpPost("{type}/{uuid}/restore")]
        public async Task<IActionResult> Restore([FromRoute] string type, [FromRoute] string uuid)
        {
            BaseModel? item = await FindDeletedAsync(type, uuid);
            if (item == null) return Types.Contains(type) ? NotFound(ApiResponse<string>.NotFound()) : UnknownType();

            item.IsDeleted = false;
            item.UpdatedOn = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Ok(ApiResponse<string>.Ok(uuid, "Restored"));
        }

        [HttpDelete("{type}/{uuid}")]
        public async Task<IActionResult> Purge([FromRoute] string type, [FromRoute] string uuid)
        {
            BaseModel? item = await FindDeletedAsync(type, uuid);
            if (item == null) return Types.Contains(type) ? NotFound(ApiResponse<string>.NotFound()) : UnknownType();

            string? objectKey = null;
            if (item is Media media)
            {
                objectKey = media.ObjectKey;
                // Cakes keep existing; they just lose the image.
                await _db.Cakes.Where(c => c.MediaId == media.Id)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.MediaId, (int?)null));
            }

            _db.Remove(item);
            await _db.SaveChangesAsync();

            if (!string.IsNullOrEmpty(objectKey) && !await _s3.DeleteFileAsync(objectKey))
                _logger.LogWarning("Purged media {Uuid} but could not delete S3 object {Key}", uuid, objectKey);

            return Ok(ApiResponse<string>.Ok(uuid, "Deleted permanently"));
        }

        private async Task<BaseModel?> FindDeletedAsync(string type, string uuid) => type switch
        {
            "cake" => await _db.Cakes.FirstOrDefaultAsync(x => x.UUID == uuid && x.IsDeleted),
            "media" => await _db.Medias.FirstOrDefaultAsync(x => x.UUID == uuid && x.IsDeleted),
            "social" => await _db.SocialMedias.FirstOrDefaultAsync(x => x.UUID == uuid && x.IsDeleted),
            "message" => await _db.ContactMessages.FirstOrDefaultAsync(x => x.UUID == uuid && x.IsDeleted),
            _ => null,
        };

        private BadRequestObjectResult UnknownType() =>
            BadRequest(ApiResponse<string>.Fail(400, "Unknown type. Use one of: " + string.Join(", ", Types)));
    }
}
