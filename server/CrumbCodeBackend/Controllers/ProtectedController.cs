using CrumbCodeBackend.Config;
using CrumbCodeBackend.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CrumbCodeBackend.Controllers
{
    /// <summary>Everything deriving from this requires an authenticated Admin.</summary>
    [Authorize(Roles = AppRoles.Admin)]
    [ApiController]
    public abstract class ProtectedController : BaseController
    {
        protected ProtectedController(
            IConfiguration configuration
        ) : base(configuration)
        {
        }
    }
}
