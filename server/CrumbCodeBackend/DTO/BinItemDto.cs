namespace CrumbCodeBackend.DTO
{
    /// <summary>One soft-deleted item, whatever its type.</summary>
    public class BinItemDto
    {
        public string UUID { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string? Subtitle { get; set; }
        public DateTime DeletedOn { get; set; }
    }
}
