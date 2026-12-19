using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Models;

namespace CrumbCodeBackend.Mappers
{
    public static class CakeTypeMapper
    {
        public static CakeTypeDto FromModelToDto(this CakeType model, int cakeCount = 0)
        {
            ArgumentNullException.ThrowIfNull(model);
            return new CakeTypeDto
            {
                Name = model.Name,
                Description = model.Description,
                Color = model.Color,
                Id = model.Id,
                UUID = model.UUID,
                CreatedOn = model.CreatedOn,
                UpdatedOn = model.UpdatedOn,
                CakeCount = cakeCount
            };
        }
    }
}
