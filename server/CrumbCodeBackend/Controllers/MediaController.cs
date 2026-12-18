using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Amazon.S3;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Interfaces;
using CrumbCodeBackend.Mappers;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Requests;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace CrumbCodeBackend.Controllers
{
    [ApiController]
    [Route("api/media")]
    public class MediaController : ProtectedController
    {
        private readonly IMediaRepository _mediaRepository;
        private readonly IAmazonS3Service _amazonS3Service;

        public MediaController(IMediaRepository mediaRepository,
            IAmazonS3Service amazonS3Service,
            IConfiguration configuration
        ) : base(configuration)
        {
            _mediaRepository = mediaRepository;
            _amazonS3Service = amazonS3Service;
        }

        [HttpPost("upsert")]
        public async Task<IActionResult> UpsertAsync(
            [FromQuery] string? uuid,
            [FromForm, System.ComponentModel.DataAnnotations.StringLength(500)] string AltText,
            [FromForm, System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(255)] string FileName,
            [FromForm] bool ShowInGallery,
            IFormFile? File)
        {

            var req = new Media
            {
                AltText = AltText,
                FileName = FileName,
                ShowInGallery = ShowInGallery,
            };

            var exists = await _mediaRepository.Exists(uuid ?? "");
            var model = new ApiResponse<MediaDto>();

            if (exists != null && uuid != null) // update
            {
                model = await _mediaRepository.UpdateAsync(uuid, req, file: File);
            }
            else
            {
                model = await _mediaRepository.CreateAsync(req, file: File);
            }

            return Ok(model);
        }

        [HttpGet("sum")]
        public async Task<IActionResult> Sum()
        {
            var req = await _mediaRepository.SumStorage();

            return Ok(req);
        }

        [HttpGet("get-all")]
        [ProducesResponseType(typeof(GetAllMediaResponse), 200)]

        public async Task<IActionResult> GetAll([FromQuery] CakeQueryObject queryObject)
        {
            var media = await _mediaRepository.GetAll(queryObject);
            if (media == null)
            {
                return BadRequest(new ApiResponse<List<CakeType>>
                {
                    Success = false,
                    StatusCode = 400,
                }
                );
            }

            return Ok(media);
        }

        [HttpGet("get-one/{id}")]
        public async Task<IActionResult> GetOne([FromRoute] string id)
        {
            var media = await _mediaRepository.GetOne(id);
            if (media == null)
            {
                return Unauthorized();
            }

            return Ok(media);
        }

        [HttpDelete("safe-delete/{uuid}")]
        public override async Task<IActionResult> SafeDelete([FromRoute] string uuid)
        {
            var model = await _mediaRepository.SafeDelete(uuid);

            if (model == null)
            {
                return BadRequest("model not gotten");
            }

            return Ok(model);
        }

        [HttpGet("download")]
        public async Task<IActionResult> DownloadFile([FromQuery] string uuid)
        {
            // Only objects that belong to a Media row can be fetched; the key is never taken from the client.
            var media = await _mediaRepository.Exists(uuid);
            if (media == null || string.IsNullOrEmpty(media.ObjectKey)) return NotFound();

            var obj = await _amazonS3Service.GetObjectAsync(media.ObjectKey);
            if (obj == null) return NotFound();

            var ext = Path.GetExtension(media.ObjectKey);
            var name = Path.GetFileNameWithoutExtension(media.FileName);
            return File(obj.ResponseStream, obj.Headers.ContentType ?? media.ContentType, (string.IsNullOrWhiteSpace(name) ? "download" : name) + ext);
        }
    }
}
