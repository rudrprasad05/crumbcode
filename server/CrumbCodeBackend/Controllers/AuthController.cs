using CrumbCodeBackend.Config;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Models.Response;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CrumbCodeBackend.Controllers
{
    /// <summary>
    /// Sign-in happens in Authentik (OIDC). The API only validates its tokens and reports who is signed in.
    /// </summary>
    [ApiController]
    [Route("api/auth")]
    public class AuthController : BaseController
    {
        public AuthController(IConfiguration configuration) : base(configuration)
        {
        }

        [Authorize(Roles = AppRoles.Admin)]
        [HttpGet("me")]
        public IActionResult Me()
        {
            return Ok(ApiResponse<LoginDTO>.Ok(new LoginDTO
            {
                Id = User.FindFirst("sub")?.Value ?? string.Empty,
                Username = User.Identity?.Name ?? string.Empty,
                Email = User.FindFirst("email")?.Value ?? string.Empty,
                Role = AppRoles.Admin,
            }));
        }
    }
}
