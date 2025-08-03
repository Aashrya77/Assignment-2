using EduHub.API.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace EduHub.API.Services
{
    public interface IUserService
    {
        // Existing methods
        Task<IEnumerable<UserDto>> GetAllUsersAsync();
        Task<UserDto?> GetUserByIdAsync(int id);
        Task<UserDto> CreateUserAsync(CreateUserRequest request);
        Task<UserDto?> UpdateUserAsync(int id, UpdateUserRequest request);
        Task<bool> DeleteUserAsync(int id);
        
        // Enhanced methods for form management
        Task<UserProfileDto?> GetUserProfileAsync(int userId);
        Task<UserResponse> UpdateProfileAsync(int userId, UpdateProfileRequest request);
        Task<UserResponse> ChangePasswordAsync(int userId, ChangePasswordRequest request);
        Task<UserPreferencesDto> GetUserPreferencesAsync(int userId);
        Task<UserResponse> UpdatePreferencesAsync(int userId, UpdatePreferencesRequest request);
        
        // Admin methods
        Task<UserResponse> CreateUserAdminAsync(AdminCreateUserRequest request);
        Task<IEnumerable<AdminUserDto>> GetAllUsersDetailedAsync();
        Task<object> GetUserStatsAsync();
        Task<UserResponse> BulkUserOperationAsync(BulkUserOperationRequest request);
        Task<UserSearchResponse> SearchUsersAsync(UserSearchRequest request);
    }
}
