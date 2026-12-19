namespace CrumbCodeBackend.DTO
{
    public class CakeTypeDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Color { get; set; } = string.Empty;
        public string UUID { get; set; } = string.Empty;
        public int Id { get; set; }
        public DateTime CreatedOn { get; set; }
        public DateTime UpdatedOn { get; set; }

        /// <summary>Number of live (not deleted) cakes in this category. Only set by list endpoints.</summary>
        public int CakeCount { get; set; }
    }
}
