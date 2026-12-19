using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CrumbCodeBackend.Data;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Interfaces;
using CrumbCodeBackend.Models.Requests;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Mvc;

namespace CrumbCodeBackend.Controllers
{
    [Route("api/site")]
    [ApiController]
    public class SiteController : BaseController
    {
        private readonly ICakeRepository _cakeRepository;
        private readonly ISocialMediaRepository _socialMediaRepository;
        private readonly IMediaRepository _mediaRepository;
        private readonly ApplicationDbContext _db;

        public SiteController(
            ApplicationDbContext db,
            ICakeRepository cakeRepository,
            IMediaRepository mediaRepository,
            ISocialMediaRepository socialMediaRepository,
            IConfiguration configuration
        ) : base(configuration)
        {
            _cakeRepository = cakeRepository;
            _mediaRepository = mediaRepository;
            _socialMediaRepository = socialMediaRepository;
            _db = db;

        }

        [HttpGet("settings")]
        public async Task<IActionResult> GetSettings()
        {
            var settings = await SettingsController.GetOrCreateAsync(_db);
            return Ok(ApiResponse<SiteSettingsDto>.Ok(SiteSettingsDto.From(settings)));
        }

        [HttpGet("get-all-cakes")]
        public async Task<IActionResult> GetAllCakes([FromQuery] CakeQueryObject queryObject)
        {
            // Public site only lists cakes that are live and available to order.
            queryObject.IsDeleted = false;
            queryObject.IsAvailable = true;
            var model = await _cakeRepository.GetAllAsync(queryObject);

            if (model == null)
            {
                return BadRequest(new ApiResponse<List<CakeDto>>
                {
                    Success = false,
                    StatusCode = 400,
                }
                );
            }

            return Ok(model);

        }

        /// <summary>Public cake detail. Hidden or deleted cakes return 404.</summary>
        [HttpGet("cake/{uuid}")]
        public async Task<IActionResult> GetCake([FromRoute] string uuid)
        {
            var res = await _cakeRepository.GetOneAsync(uuid);
            if (res.Data == null || res.Data.IsDeleted || !res.Data.IsAvailable)
                return NotFound(ApiResponse<CakeDto>.NotFound());
            return Ok(ApiResponse<CakeDto>.Ok(res.Data));
        }

        [HttpGet("get-all-social-media")]
        public async Task<IActionResult> GetAlSM([FromQuery] CakeQueryObject queryObject)
        {
            queryObject.IsDeleted = false;
            queryObject.IsActive = true;
            var model = await _socialMediaRepository.GetAllAsync(queryObject);

            if (model == null)
            {
                return BadRequest(new ApiResponse<List<SocialMediaDto>>
                {
                    Success = false,
                    StatusCode = 400,

                }
                );
            }
            return Ok(model);
        }

        [HttpGet("get-all-media")]
        public async Task<IActionResult> GetAllMedia([FromQuery] CakeQueryObject queryObject)
        {
            // Only media the admin marked for the public gallery.
            queryObject.IsDeleted = false;
            queryObject.ShowInGallery = true;
            var model = await _mediaRepository.GetAll(queryObject);

            if (model == null)
            {
                return BadRequest(new ApiResponse<List<SocialMediaDto>>
                {
                    Success = false,
                    StatusCode = 400,

                }
                );
            }
            return Ok(model);
        }
    }
}
