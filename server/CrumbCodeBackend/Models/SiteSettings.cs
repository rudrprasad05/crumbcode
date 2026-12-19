using System.ComponentModel.DataAnnotations;

namespace CrumbCodeBackend.Models
{
    /// <summary>Single-row table with the editable text of the public site.</summary>
    public class SiteSettings : BaseModel
    {
        [MaxLength(100)] public string SiteName { get; set; } = "Crumb Code";
        [MaxLength(200)] public string Tagline { get; set; } = string.Empty;
        [MaxLength(200)] public string Email { get; set; } = string.Empty;
        [MaxLength(50)] public string Phone { get; set; } = string.Empty;
        [MaxLength(300)] public string Address { get; set; } = string.Empty;
        [MaxLength(300)] public string OpeningHours { get; set; } = string.Empty;
        [MaxLength(200)] public string HeroTitle { get; set; } = string.Empty;
        [MaxLength(500)] public string HeroSubtitle { get; set; } = string.Empty;
        [MaxLength(200)] public string AboutHeading { get; set; } = string.Empty;
        [MaxLength(2000)] public string AboutText { get; set; } = string.Empty;
        [MaxLength(300)] public string FooterText { get; set; } = string.Empty;
        [MaxLength(300)] public string MetaDescription { get; set; } = string.Empty;

        /// <summary>Starting copy, matching the text the public site shipped with. Admins edit it at /admin/site.</summary>
        public static SiteSettings CreateDefault() => new()
        {
            SiteName = "Crumb Code",
            Tagline = "Reach out for a custom cake",
            HeroTitle = "Delicious Cakes For Everyone",
            HeroSubtitle = "From birthdays to weddings or simply because you deserve a treat, we have the perfect cake for every occasion.",
            AboutHeading = "Enjoy Freshly Baked Goodness",
            AboutText = "From our kitchen to your table, every treat is crafted with love. Indulge in flavors made to warm hearts and create sweet memories.",
            FooterText = "Powered By Procyon",
            MetaDescription = "Freshly baked cakes, cupcakes and desserts for every occasion.",
            CreatedOn = DateTime.UtcNow,
            UpdatedOn = DateTime.UtcNow,
        };
    }
}
