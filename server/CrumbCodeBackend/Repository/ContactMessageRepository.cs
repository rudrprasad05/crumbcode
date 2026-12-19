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
    public class ContactMessageRepository : IContactMessageRepository
    {
        private readonly ApplicationDbContext _context;
        private readonly IAmazonS3Service _amazonS3Service;
        private readonly INotificationService _notificationService;

        public ContactMessageRepository(INotificationService notificationService, ApplicationDbContext applicationDbContext, IAmazonS3Service amazonS3Service)
        {
            _context = applicationDbContext;
            _amazonS3Service = amazonS3Service;
            _notificationService = notificationService;

        }

        public async Task<ApiResponse<ContactMessageDto>> CreateAsync(ContactMessage cake)
        {
            var model = await _context.ContactMessages.AddAsync(cake);
            await _context.SaveChangesAsync();

            var result = model.Entity.FromModelToDto();

            await _notificationService.CreateNotificationAsync(
                title: "New Message",
                message: result.Name + " sent a " + result.Type.ToString().ToLowerInvariant() + " message",
                type: NotificationType.INFO,
                actionUrl: "/admin/messages"
            );

            return new ApiResponse<ContactMessageDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };
        }

        public Task<ContactMessage?> Exists(string uuid)
        {
            var cake = _context.ContactMessages.FirstOrDefaultAsync(c => c.UUID == uuid);
            return cake;
        }

        public async Task<ApiResponse<List<ContactMessageDto>>> GetAllAsync(ContactMessageQueryObject queryObject)
        {
            var query = _context.ContactMessages.Where(m => !m.IsDeleted);

            if (queryObject.Status.HasValue)
                query = query.Where(m => m.Status == queryObject.Status.Value);

            if (!string.IsNullOrWhiteSpace(queryObject.Search))
            {
                var term = queryObject.Search.Trim();
                query = query.Where(m => m.Name.Contains(term) || m.Email.Contains(term) || m.Message.Contains(term));
            }

            var totalCount = await query.CountAsync();
            var skip = (queryObject.PageNumber - 1) * queryObject.PageSize;

            // Inbox order: newest first.
            query = query.OrderByDescending(m => m.CreatedOn);

            var res = await query
                .Include(c => c.User)
                .Skip(skip)
                .Take(queryObject.PageSize)
                .ToListAsync();

            return new ApiResponse<List<ContactMessageDto>>
            {
                Success = true,
                StatusCode = 200,
                Data = res.Select(m => m.FromModelToDto()).ToList(),
                Meta = new MetaData
                {
                    TotalCount = totalCount,
                    PageNumber = queryObject.PageNumber,
                    PageSize = queryObject.PageSize
                }
            };
        }

        public async Task<ApiResponse<ContactMessageDto>> UpdateStatusAsync(string uuid, ContactMessageStatus status)
        {
            var model = await _context.ContactMessages.FirstOrDefaultAsync(m => m.UUID == uuid && !m.IsDeleted);
            if (model == null) return ApiResponse<ContactMessageDto>.NotFound();

            model.Status = status;
            model.IsRead = true;
            model.UpdatedOn = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return ApiResponse<ContactMessageDto>.Ok(model.FromModelToDto());
        }

        public async Task<ApiResponse<ContactMessageDto>> MarkReadAsync(string uuid, bool isRead)
        {
            var model = await _context.ContactMessages.FirstOrDefaultAsync(m => m.UUID == uuid && !m.IsDeleted);
            if (model == null) return ApiResponse<ContactMessageDto>.NotFound();

            model.IsRead = isRead;
            await _context.SaveChangesAsync();
            return ApiResponse<ContactMessageDto>.Ok(model.FromModelToDto());
        }

        public async Task<ApiResponse<ContactMessageDto>> GetOneAsync(string uuid)
        {
            var model = await _context.ContactMessages
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.UUID == uuid);

            if (model == null)
            {
                return new ApiResponse<ContactMessageDto>
                {
                    Success = false,
                    StatusCode = 404
                };
            }

            var result = model?.FromModelToDto();
            return new ApiResponse<ContactMessageDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };
        }

        public async Task<ApiResponse<ContactMessageDto>> SafeDelete(string uuid)
        {
            var model = await _context.ContactMessages.FirstOrDefaultAsync((c) => c.UUID == uuid) ?? throw new KeyNotFoundException("Message not found");

            model.IsDeleted = true;
            model.UpdatedOn = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var result = model.FromModelToDto();
            return new ApiResponse<ContactMessageDto>
            {
                Success = true,
                StatusCode = 200,
                Data = result,
            };
        }

    }
}