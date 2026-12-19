using System.ComponentModel.DataAnnotations;
using CrumbCodeBackend.Models;

namespace CrumbCodeBackend.DTO
{
    public class SiteSettingsDto
    {
        [Required, MaxLength(100)] public string SiteName { get; set; } = string.Empty;
        [MaxLength(200)] public string Tagline { get; set; } = string.Empty;
        [MaxLength(200), EmailAddress] public string Email { get; set; } = string.Empty;
        [MaxLength(50)] public string Phone { get; set; } = string.Empty;
        [MaxLength(300)] public string Address { get; set; } = string.Empty;
        [MaxLength(300)] public string OpeningHours { get; set; } = string.Empty;
        [MaxLength(200)] public string HeroTitle { get; set; } = string.Empty;
        [MaxLength(500)] public string HeroSubtitle { get; set; } = string.Empty;
        [MaxLength(200)] public string AboutHeading { get; set; } = string.Empty;
        [MaxLength(2000)] public string AboutText { get; set; } = string.Empty;
        [MaxLength(300)] public string FooterText { get; set; } = string.Empty;
        [MaxLength(300)] public string MetaDescription { get; set; } = string.Empty;
        public DateTime UpdatedOn { get; set; }

        public static SiteSettingsDto From(SiteSettings s) => new()
        {
            SiteName = s.SiteName,
            Tagline = s.Tagline,
            Email = s.Email,
            Phone = s.Phone,
            Address = s.Address,
            OpeningHours = s.OpeningHours,
            HeroTitle = s.HeroTitle,
            HeroSubtitle = s.HeroSubtitle,
            AboutHeading = s.AboutHeading,
            AboutText = s.AboutText,
            FooterText = s.FooterText,
            MetaDescription = s.MetaDescription,
            UpdatedOn = s.UpdatedOn,
        };

        public void ApplyTo(SiteSettings s)
        {
            s.SiteName = SiteName.Trim();
            s.Tagline = Tagline.Trim();
            s.Email = Email.Trim();
            s.Phone = Phone.Trim();
            s.Address = Address.Trim();
            s.OpeningHours = OpeningHours.Trim();
            s.HeroTitle = HeroTitle.Trim();
            s.HeroSubtitle = HeroSubtitle.Trim();
            s.AboutHeading = AboutHeading.Trim();
            s.AboutText = AboutText.Trim();
            s.FooterText = FooterText.Trim();
            s.MetaDescription = MetaDescription.Trim();
            s.UpdatedOn = DateTime.UtcNow;
        }
    }
}
