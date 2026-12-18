using System.ComponentModel.DataAnnotations;

namespace CrumbCodeBackend.Models.Requests
{
    public class ContactMessageRequest
    {
        public class NewContactMessageRequest
        {
            [Required, StringLength(100, MinimumLength = 2)] public string Name { get; set; } = null!;
            [Required, EmailAddress, StringLength(256)] public string Email { get; set; } = null!;
            [Required, StringLength(4000, MinimumLength = 2)] public string Message { get; set; } = null!;
            public ContactMessageTypes Type { get; set; } = ContactMessageTypes.INFO;
            /// <summary>Honeypot. Real users never fill this in (hidden field).</summary>
            [StringLength(200)] public string? Website { get; set; }
        }
    }
}
