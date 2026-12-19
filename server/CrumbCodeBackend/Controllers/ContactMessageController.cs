using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CrumbCodeBackend.Controllers;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Interfaces;
using CrumbCodeBackend.Mappers;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Requests;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using static CrumbCodeBackend.Models.Requests.CakeRequestObject;
using static CrumbCodeBackend.Models.Requests.ContactMessageRequest;
using static CrumbCodeBackend.Models.Response.CakeResonse;


namespace CrumbCodeBackend.Controllers
{
    [Route("api/contact")]
    [ApiController]
    public class ContactMessageController : ProtectedController
    {
        private readonly IContactMessageRepository _contactMessage;

        public ContactMessageController(
            IContactMessageRepository contactMessage,
            IConfiguration configuration
        ) : base(configuration)
        {
            _contactMessage = contactMessage;
        }

        [HttpGet("get-all")]
        public async Task<IActionResult> GetAll([FromQuery] ContactMessageQueryObject queryObject)
        {
            var model = await _contactMessage.GetAllAsync(queryObject);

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

        [HttpGet("get-one")]
        public async Task<IActionResult> GetOne([FromQuery] string uuid)
        {
            var model = await _contactMessage.GetOneAsync(uuid);

            if (model == null)
            {
                return BadRequest("model not gotten");
            }

            return Ok(model);

        }

        [HttpPost("status")]
        public async Task<IActionResult> UpdateStatus([FromQuery] string uuid, [FromQuery] ContactMessageStatus status)
        {
            var model = await _contactMessage.UpdateStatusAsync(uuid, status);
            return model.Success ? Ok(model) : NotFound(model);
        }

        [HttpPost("mark-read")]
        public async Task<IActionResult> MarkRead([FromQuery] string uuid, [FromQuery] bool isRead = true)
        {
            var model = await _contactMessage.MarkReadAsync(uuid, isRead);
            return model.Success ? Ok(model) : NotFound(model);
        }

        /// <summary>Public contact form. Anonymous, rate limited, honeypot-protected.</summary>
        [AllowAnonymous]
        [EnableRateLimiting("contact")]
        [HttpPost("upsert")]
        public async Task<IActionResult> UpsertAsync([FromBody] NewContactMessageRequest request)
        {
            // Bots fill the hidden field. Pretend success so they do not adapt.
            if (!string.IsNullOrWhiteSpace(request.Website))
                return Ok(ApiResponse<string>.Ok("ok"));

            var cake = request.FromNewRequestToModel();
            var model = await _contactMessage.CreateAsync(cake);

            return Ok(model);

        }

        [HttpDelete("safe-delete/{uuid}")]
        [ProducesResponseType(typeof(CreateNewCakeResponse), 200)]
        public override async Task<IActionResult> SafeDelete([FromRoute] string uuid)
        {
            var model = await _contactMessage.SafeDelete(uuid);

            if (model == null)
            {
                return BadRequest("model not gotten");
            }

            return Ok(model);
        }

    }
}