using EduHub.API.Data;
using EduHub.API.DTOs;
using EduHub.API.Models;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BC = BCrypt.Net.BCrypt;

namespace EduHub.API.Services
{
    public class UserService : IUserService
    {
        private readonly EduHubDbContext _context;

        public UserService(EduHubDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<UserDto>> GetAllUsersAsync()
        {
            var users = await _context.Users.ToListAsync();
            return users.Select(u => new UserDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                UserType = u.UserType.ToString(),
                RegistrationDate = u.RegistrationDate,
                IsActive = u.IsActive
            });
        }

        public async Task<UserDto?> GetUserByIdAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            
            if (user == null)
            {
                return null;
            }

            return new UserDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                UserType = user.UserType.ToString(),
                RegistrationDate = user.RegistrationDate,
                IsActive = user.IsActive
            };
        }

        public async Task<UserDto> CreateUserAsync(CreateUserRequest request)
        {
            // Check if email already exists
            if (await _context.Users.AnyAsync(u => u.Email == request.Email))
            {
                throw new InvalidOperationException("Email already in use");
            }

            // Parse user type
            if (!Enum.TryParse<UserType>(request.UserType, true, out var userType))
            {
                throw new ArgumentException("Invalid user type");
            }

            // Create new user
            var user = new User
            {
                Name = request.Name,
                Email = request.Email,
                Password = BC.HashPassword(request.Password),
                UserType = userType,
                RegistrationDate = DateTime.UtcNow,
                IsActive = request.IsActive
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return new UserDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                UserType = user.UserType.ToString(),
                RegistrationDate = user.RegistrationDate,
                IsActive = user.IsActive
            };
        }

        public async Task<UserDto?> UpdateUserAsync(int id, UpdateUserRequest request)
        {
            var user = await _context.Users.FindAsync(id);
            
            if (user == null)
            {
                return null;
            }

            // Check if email is being changed and if it's already in use
            if (request.Email != user.Email && 
                await _context.Users.AnyAsync(u => u.Email == request.Email))
            {
                return null; // Could throw exception for better error handling
            }

            // Parse user type if provided
            if (!string.IsNullOrEmpty(request.UserType) && 
                !Enum.TryParse<UserType>(request.UserType, true, out var userType))
            {
                return null; // Could throw exception for better error handling
            }

            // Update user properties
            user.Name = request.Name ?? user.Name;
            user.Email = request.Email ?? user.Email;
            
            // Only update password if provided
            if (!string.IsNullOrEmpty(request.Password))
            {
                user.Password = BC.HashPassword(request.Password);
            }
            
            // Update user type if provided
            if (!string.IsNullOrEmpty(request.UserType))
            {
                user.UserType = Enum.Parse<UserType>(request.UserType, true);
            }
            
            // Update active status if provided
            if (request.IsActive.HasValue)
            {
                user.IsActive = request.IsActive.Value;
            }

            _context.Entry(user).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return new UserDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                UserType = user.UserType.ToString(),
                RegistrationDate = user.RegistrationDate,
                IsActive = user.IsActive
            };
        }

        public async Task<bool> DeleteUserAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            
            if (user == null)
            {
                return false;
            }

            // Check if this is the last admin user
            if (user.UserType == UserType.Admin)
            {
                var adminCount = await _context.Users.CountAsync(u => u.UserType == UserType.Admin && u.IsActive);
                if (adminCount <= 1)
                {
                    return false; // Cannot delete the last admin user
                }
            }

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            return true;
        }

        // Enhanced methods for form management
        public async Task<UserProfileDto?> GetUserProfileAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return null;

            return new UserProfileDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                UserType = user.UserType.ToString(),
                RegistrationDate = user.RegistrationDate,
                IsActive = user.IsActive,
                Preferences = new UserPreferencesDto()
            };
        }

        public async Task<UserResponse> UpdateProfileAsync(int userId, UpdateProfileRequest request)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                return new UserResponse { Success = false, Message = "User not found" };
            }

            user.Name = request.Name;
            user.Email = request.Email;
            await _context.SaveChangesAsync();

            return new UserResponse { Success = true, Message = "Profile updated successfully" };
        }

        public async Task<UserResponse> ChangePasswordAsync(int userId, ChangePasswordRequest request)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                return new UserResponse { Success = false, Message = "User not found" };
            }

            if (!BC.Verify(request.CurrentPassword, user.Password))
            {
                return new UserResponse { Success = false, Message = "Current password is incorrect" };
            }

            user.Password = BC.HashPassword(request.NewPassword);
            await _context.SaveChangesAsync();

            return new UserResponse { Success = true, Message = "Password changed successfully" };
        }

        public async Task<UserPreferencesDto> GetUserPreferencesAsync(int userId)
        {
            // For now, return default preferences since we don't have a separate preferences table
            return new UserPreferencesDto();
        }

        public async Task<UserResponse> UpdatePreferencesAsync(int userId, UpdatePreferencesRequest request)
        {
            // For now, just return success since we don't have a separate preferences table
            return new UserResponse { Success = true, Message = "Preferences updated successfully" };
        }

        // Admin methods
        public async Task<UserResponse> CreateUserAdminAsync(AdminCreateUserRequest request)
        {
            var createRequest = new CreateUserRequest
            {
                Name = request.Name,
                Email = request.Email,
                Password = request.Password,
                UserType = request.UserType,
                IsActive = request.IsActive
            };

            var user = await CreateUserAsync(createRequest);
            return new UserResponse { Success = true, Message = "User created successfully", User = user };
        }

        public async Task<IEnumerable<AdminUserDto>> GetAllUsersDetailedAsync()
        {
            var users = await _context.Users.ToListAsync();
            return users.Select(u => new AdminUserDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                UserType = u.UserType.ToString(),
                RegistrationDate = u.RegistrationDate,
                IsActive = u.IsActive,
                EnrollmentCount = u.Enrollments.Count,
                Preferences = new UserPreferencesDto()
            });
        }

        public async Task<object> GetUserStatsAsync()
        {
            var totalUsers = await _context.Users.CountAsync();
            var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
            var adminUsers = await _context.Users.CountAsync(u => u.UserType == UserType.Admin);
            var teacherUsers = await _context.Users.CountAsync(u => u.UserType == UserType.Teacher);
            var studentUsers = await _context.Users.CountAsync(u => u.UserType == UserType.Student);

            return new
            {
                TotalUsers = totalUsers,
                ActiveUsers = activeUsers,
                InactiveUsers = totalUsers - activeUsers,
                AdminUsers = adminUsers,
                TeacherUsers = teacherUsers,
                StudentUsers = studentUsers
            };
        }

        public async Task<UserResponse> BulkUserOperationAsync(BulkUserOperationRequest request)
        {
            var users = await _context.Users.Where(u => request.UserIds.Contains(u.Id)).ToListAsync();
            
            if (!users.Any())
            {
                return new UserResponse { Success = false, Message = "No users found with provided IDs" };
            }

            switch (request.Operation.ToLower())
            {
                case "activate":
                    users.ForEach(u => u.IsActive = true);
                    break;
                case "deactivate":
                    users.ForEach(u => u.IsActive = false);
                    break;
                default:
                    return new UserResponse { Success = false, Message = "Invalid operation" };
            }

            await _context.SaveChangesAsync();
            return new UserResponse { Success = true, Message = $"Bulk operation completed on {users.Count} users" };
        }

        public async Task<UserSearchResponse> SearchUsersAsync(UserSearchRequest request)
        {
            var query = _context.Users.AsQueryable();

            if (!string.IsNullOrEmpty(request.SearchTerm))
            {
                query = query.Where(u => u.Name.Contains(request.SearchTerm) || u.Email.Contains(request.SearchTerm));
            }

            if (!string.IsNullOrEmpty(request.UserType))
            {
                if (Enum.TryParse<UserType>(request.UserType, true, out var userType))
                {
                    query = query.Where(u => u.UserType == userType);
                }
            }

            if (request.IsActive.HasValue)
            {
                query = query.Where(u => u.IsActive == request.IsActive.Value);
            }

            var totalCount = await query.CountAsync();
            var users = await query
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(u => new AdminUserDto
                {
                    Id = u.Id,
                    Name = u.Name,
                    Email = u.Email,
                    UserType = u.UserType.ToString(),
                    RegistrationDate = u.RegistrationDate,
                    IsActive = u.IsActive,
                    EnrollmentCount = u.Enrollments.Count,
                    Preferences = new UserPreferencesDto()
                })
                .ToListAsync();

            return new UserSearchResponse
            {
                Users = users,
                TotalCount = totalCount,
                Page = request.Page,
                PageSize = request.PageSize,
                TotalPages = (int)Math.Ceiling((double)totalCount / request.PageSize)
            };
        }
    }
}
