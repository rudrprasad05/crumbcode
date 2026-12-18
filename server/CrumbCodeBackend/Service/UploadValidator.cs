namespace CrumbCodeBackend.Service
{
    /// <summary>Allowlist + magic-byte sniffing. The client-supplied content type and extension are never trusted.</summary>
    public static class UploadValidator
    {
        public const long MaxBytes = 10 * 1024 * 1024;

        public record Result(bool Ok, string? Error, string ContentType = "", string Extension = "");

        public static async Task<Result> ValidateImageAsync(IFormFile file)
        {
            if (file.Length == 0) return new(false, "file is empty");
            if (file.Length > MaxBytes) return new(false, "file larger than 10 MB");

            var header = new byte[16];
            int read;
            await using (var s = file.OpenReadStream())
                read = await s.ReadAsync(header.AsMemory(0, header.Length));

            if (Starts(header, read, 0xFF, 0xD8, 0xFF)) return new(true, null, "image/jpeg", ".jpg");
            if (Starts(header, read, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return new(true, null, "image/png", ".png");
            if (Starts(header, read, (byte)'G', (byte)'I', (byte)'F', (byte)'8')) return new(true, null, "image/gif", ".gif");
            if (read >= 12 && Starts(header, read, (byte)'R', (byte)'I', (byte)'F', (byte)'F')
                && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P')
                return new(true, null, "image/webp", ".webp");

            return new(false, "only JPEG, PNG, GIF and WebP images are allowed");
        }

        private static bool Starts(byte[] data, int read, params byte[] sig)
        {
            if (read < sig.Length) return false;
            for (var i = 0; i < sig.Length; i++) if (data[i] != sig[i]) return false;
            return true;
        }
    }
}
