namespace CrumbCodeBackend.Middleware
{
    public class SecurityHeadersMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly bool _isDev;

        public SecurityHeadersMiddleware(RequestDelegate next, IHostEnvironment env)
        {
            _next = next;
            _isDev = env.IsDevelopment();
        }

        public Task InvokeAsync(HttpContext context)
        {
            context.Response.OnStarting(() =>
            {
                var h = context.Response.Headers;
                h["X-Content-Type-Options"] = "nosniff";
                h["X-Frame-Options"] = "DENY";
                h["Referrer-Policy"] = "no-referrer";
                h["Cache-Control"] = "no-store";
                // The API serves JSON only; nothing in it should ever render as a page.
                if (!context.Request.Path.StartsWithSegments("/swagger"))
                    h["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
                if (!_isDev) h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
                return Task.CompletedTask;
            });
            return _next(context);
        }
    }
}
