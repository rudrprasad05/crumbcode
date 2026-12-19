using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CrumbCodeBackend.Models.Requests
{
    public class CakeQueryObject
    {

        private const int MaxPageSize = 100;
        private int _pageSize = 10;
        private int _pageNumber = 1;
        public int PageNumber
        {
            get => _pageNumber;
            set => _pageNumber = value < 1 ? 1 : value;
        }
        public bool? IsAvailable { get; set; }
        public bool? IsDeleted { get; set; }
        public bool? ShowInGallery { get; set; }
        /// <summary>Social links only.</summary>
        public bool? IsActive { get; set; }
        public ESortBy SortBy { get; set; } = ESortBy.ASC;

        /// <summary>Free-text filter. Each endpoint decides which fields it searches.</summary>
        [System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string? Search { get; set; }
        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = value < 1 ? 1 : (value > MaxPageSize ? MaxPageSize : value);
        }
    }

    public class ContactMessageQueryObject : CakeQueryObject
    {
        public Models.ContactMessageStatus? Status { get; set; }
    }

    public enum ESortBy
    {
        ASC, DSC
    }
}