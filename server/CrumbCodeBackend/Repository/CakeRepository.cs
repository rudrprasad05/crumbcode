using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CrumbCodeBackend.Data;
using CrumbCodeBackend.DTO;
using CrumbCodeBackend.Interfaces;
using CrumbCodeBackend.Mappers;
using CrumbCodeBackend.Models;
using CrumbCodeBackend.Models.Requests;
using CrumbCodeBackend.Models.Response;
using Microsoft.EntityFrameworkCore;

namespace CrumbCodeBackend.Repository
{
    public class CakeRepository : ICakeRepository
    {
        private readonly ApplicationDbContext _context;
        private readonly IAmazonS3Service _amazonS3Service;
        private readonly INotificationService _notificationService;

        public CakeRepository(INotificationService notificationService, ApplicationDbContext applicationDbContext, IAmazonS3Service amazonS3Service)
        {
            _context = applicationDbContext;
            _amazonS3Service = amazonS3Service;
            _notificationService = notificationService;

        }

        public async Task<ApiResponse<CakeDto>> CreateAsync(Cake cake, List<int>? allergenIds = null)
        {
            if (allergenIds != null)
                cake.Allergens = await LoadAllergensAsync(allergenIds);

            var model = await _context.Cakes.AddAsync(cake);
            await _context.SaveChangesAsync();

            var result = await ToDtoWithMediaAsync(model.Entity);

            await _notificationService.CreateNotificationAsync(
                title: "New Cake",
                message: "The cake " + result.Name + " was created",
                type: NotificationType.SUCCESS,
                actionUrl: "/admin/cakes/edit/" + result.UUID
            );

            return new ApiResponse<CakeDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };
        }

        public async Task<ApiResponse<CakeDto>> UpdateAsync(string uuid, Cake updatedCake, List<int>? allergenIds = null)
        {
            var existingCake = await _context.Cakes
                .Include(c => c.Allergens)
                .FirstOrDefaultAsync(c => c.UUID == uuid) ?? throw new KeyNotFoundException("Cake not found");

            // Update fields manually
            existingCake.Name = updatedCake.Name;
            existingCake.Description = updatedCake.Description;
            existingCake.Price = updatedCake.Price;
            existingCake.MediaId = updatedCake.MediaId;
            existingCake.CakeTypeId = updatedCake.CakeTypeId;
            existingCake.IsAvailable = updatedCake.IsAvailable;
            existingCake.UpdatedOn = DateTime.UtcNow;

            if (allergenIds != null)
            {
                existingCake.Allergens.Clear();
                foreach (var allergen in await LoadAllergensAsync(allergenIds))
                    existingCake.Allergens.Add(allergen);
            }

            await _context.SaveChangesAsync();

            var result = await ToDtoWithMediaAsync(existingCake);

            await _notificationService.CreateNotificationAsync(
                title: "Cake Updated",
                message: "The cake " + result.Name + " was updated successfully",
                type: NotificationType.SUCCESS,
                actionUrl: "/admin/cakes/edit/" + result.UUID
            );

            return new ApiResponse<CakeDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };
        }

        // Loads Media and CakeType if needed and maps to a DTO with a signed image URL.
        private async Task<CakeDto> ToDtoWithMediaAsync(Cake cake)
        {
            var entry = _context.Entry(cake);
            if (entry.State != EntityState.Detached)
            {
                if (!entry.Reference(c => c.Media).IsLoaded) await entry.Reference(c => c.Media).LoadAsync();
                if (!entry.Reference(c => c.CakeType).IsLoaded) await entry.Reference(c => c.CakeType).LoadAsync();
                if (!entry.Collection(c => c.Allergens).IsLoaded) await entry.Collection(c => c.Allergens).LoadAsync();
            }

            var dto = cake.FromModelToDto();
            dto.Media = null;
            if (cake.Media != null && !cake.Media.IsDeleted)
            {
                var signedUrl = await _amazonS3Service.GetImageSignedUrl(cake.Media.ObjectKey);
                dto.Media = cake.Media.FromModelToDTO(signedUrl);
            }
            return dto;
        }

        private async Task<List<Allergen>> LoadAllergensAsync(List<int> ids)
        {
            var distinct = ids.Distinct().ToList();
            return await _context.Allergens.Where(a => distinct.Contains(a.Id)).ToListAsync();
        }

        public Task<Cake?> Exists(string uuid)
        {
            var cake = _context.Cakes.FirstOrDefaultAsync(c => c.UUID == uuid);
            return cake;
        }

        public async Task<ApiResponse<CakeDto>> Restore(string uuid)
        {
            var cake = await Exists(uuid);
            if (cake == null)
            {
                return new ApiResponse<CakeDto>
                {
                    Success = false,
                    StatusCode = 400,
                    Message = "no cake found",
                };
            }

            cake.IsDeleted = false;
            cake.UpdatedOn = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            var result = await ToDtoWithMediaAsync(cake);

            await _notificationService.CreateNotificationAsync(
                title: "Cake Restored",
                message: "The cake " + result.Name + " was restored successfully",
                type: NotificationType.SUCCESS,
                actionUrl: "/admin/cakes/edit/" + result.UUID
            );

            return new ApiResponse<CakeDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };

        }


        public async Task<ApiResponse<List<CakeDto>>> GetAllAsync(CakeQueryObject queryObject)
        {
            var cakesQuery = _context.Cakes
                .Include(c => c.Media)
                .Include(c => c.CakeType)
                .Include(c => c.Allergens)
                .AsSplitQuery()
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(queryObject.Search))
            {
                var term = queryObject.Search.Trim();
                cakesQuery = cakesQuery.Where(c => c.Name.Contains(term) || c.Description.Contains(term));
            }

            // Filtering
            if (queryObject.IsAvailable.HasValue)
            {
                cakesQuery = cakesQuery.Where(c => c.IsAvailable == queryObject.IsAvailable.Value);
            }

            if (queryObject.IsDeleted.HasValue)
            {
                cakesQuery = cakesQuery.Where(c => c.IsDeleted == queryObject.IsDeleted.Value);
            }

            // Sorting
            cakesQuery = queryObject.SortBy switch
            {
                ESortBy.ASC => cakesQuery.OrderBy(c => c.CreatedOn),
                ESortBy.DSC => cakesQuery.OrderByDescending(c => c.CreatedOn),
                _ => cakesQuery.OrderByDescending(c => c.CreatedOn)
            };

            // Total count before pagination
            var totalCount = await cakesQuery.CountAsync();

            // Pagination
            var skip = (queryObject.PageNumber - 1) * queryObject.PageSize;
            var cakes = await cakesQuery
                .Skip(skip)
                .Take(queryObject.PageSize)
                .ToListAsync();

            // Mapping to DTOs
            var result = new List<CakeDto>();
            foreach (var cake in cakes)
            {
                result.Add(await ToDtoWithMediaAsync(cake));
            }

            return new ApiResponse<List<CakeDto>>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
                Meta = new MetaData
                {
                    TotalCount = totalCount,
                    PageNumber = queryObject.PageNumber,
                    PageSize = queryObject.PageSize
                }
            };
        }


        public async Task<ApiResponse<CakeDto>> GetOneAsync(string uuid)
        {
            var cake = await _context.Cakes
            .Include(c => c.Media)
            .Include(c => c.CakeType)
            .Include(c => c.Allergens)
            .FirstOrDefaultAsync(c => c.UUID == uuid);

            if (cake == null) {
                return new ApiResponse<CakeDto>
                {
                    Success = false,
                    StatusCode = 400,
                };
            }

            var dto = await ToDtoWithMediaAsync(cake);

            return new ApiResponse<CakeDto>
            {
                Success = true,
                StatusCode = 200,
                Data = dto,
            };
        }

        public async Task<ApiResponse<CakeDto>> SafeDelete(string uuid)
        {
            var model = await _context.Cakes.FirstOrDefaultAsync((c) => c.UUID == uuid) ?? throw new KeyNotFoundException("Cake not found");

            model.IsDeleted = true;
            model.UpdatedOn = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var result = model.FromModelToDto();

            await _notificationService.CreateNotificationAsync(
                title: "Cake Deleted",
                message: "The cake " + result.Name + " was deleted",
                type: NotificationType.WARNING,
                actionUrl: "/admin/bin?type=cake"
            );

            return new ApiResponse<CakeDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };
        }
    }
}