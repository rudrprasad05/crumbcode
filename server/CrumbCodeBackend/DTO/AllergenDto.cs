using System.ComponentModel.DataAnnotations;
using CrumbCodeBackend.Models;

namespace CrumbCodeBackend.DTO
{
    public class AllergenDto
    {
        public int Id { get; set; }
        public string UUID { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int CakeCount { get; set; }

        public static AllergenDto From(Allergen a, int cakeCount = 0) => new()
        {
            Id = a.Id,
            UUID = a.UUID,
            Name = a.Name,
            Description = a.Description,
            CakeCount = cakeCount,
        };
    }

    public class AllergenRequest
    {
        [Required, MaxLength(100)] public string Name { get; set; } = string.Empty;
        [MaxLength(500)] public string Description { get; set; } = string.Empty;
    }
}
