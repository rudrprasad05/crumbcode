using System.ComponentModel.DataAnnotations;

namespace CrumbCodeBackend.Models.Requests
{
    public class CakeTypeRequestObject
    {
        public class NewCakeTypeRequest
        {
            [Required, MaxLength(50)]
            public string Name { get; set; } = string.Empty;

            [MaxLength(500)]
            public string Description { get; set; } = string.Empty;

            [Required, MaxLength(30)]
            public string Color { get; set; } = string.Empty;
        }
    }
}
