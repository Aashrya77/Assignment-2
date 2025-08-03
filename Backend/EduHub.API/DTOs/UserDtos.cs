using System;
using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;

namespace EduHub.API.DTOs
{
    // User DTO for returning user data
    public class UserDto
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string UserType { get; set; }
        public DateTime RegistrationDate { get; set; }
        public bool IsActive { get; set; }
    }

    // Request DTO for creating a new user
    public class CreateUserRequest
    {
        [Required]
        public string Name { get; set; }
        
        [Required]
        [EmailAddress]
        public string Email { get; set; }
        
        [Required]
        [MinLength(6)]
        public string Password { get; set; }
        
        [Required]
        public string UserType { get; set; }
        
        public bool IsActive { get; set; } = true;
    }

    // Request DTO for updating an existing user
    public class UpdateUserRequest
    {
        public int Id { get; set; }
        
        public string Name { get; set; }
        
        [EmailAddress]
        public string Email { get; set; }
        
        // Password is optional for updates - only validate if provided
        [MinLength(6)]
        public string? Password { get; set; }
        
        public string UserType { get; set; }
        
        public bool? IsActive { get; set; }
    }

    // Response DTO for user operations
    public class UserResponse
    {
        public bool Success { get; set; }
        public string Message { get; set; }
        public UserDto User { get; set; }
    }

    // DTO for user profile management
    public class UserProfileDto
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string Phone { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string Bio { get; set; }
        public string UserType { get; set; }
        public DateTime RegistrationDate { get; set; }
        public bool IsActive { get; set; }
        public UserPreferencesDto Preferences { get; set; }
    }

    // DTO for updating user profile
    public class UpdateProfileRequest
    {
        [Required]
        [StringLength(100)]
        public string Name { get; set; }
        
        [Required]
        [EmailAddress]
        [StringLength(255)]
        public string Email { get; set; }
        
        [Phone]
        [StringLength(20)]
        public string Phone { get; set; }
        
        public DateTime? DateOfBirth { get; set; }
        
        [StringLength(500)]
        public string Bio { get; set; }
    }

    // DTO for password change
    public class ChangePasswordRequest
    {
        [Required]
        public string CurrentPassword { get; set; }
        
        [Required]
        [MinLength(6)]
        public string NewPassword { get; set; }
    }

    // DTO for user preferences
    public class UserPreferencesDto
    {
        public string LearningGoal { get; set; } = string.Empty;
        public string ExperienceLevel { get; set; } = string.Empty;
        public List<string> Interests { get; set; } = new List<string>();
        public string Language { get; set; } = "english";
        public bool EmailNotifications { get; set; } = true;
        public bool CourseReminders { get; set; } = true;
    }

    // DTO for updating user preferences
    public class UpdatePreferencesRequest
    {
        public string LearningGoal { get; set; } = string.Empty;
        public string ExperienceLevel { get; set; } = string.Empty;
        public List<string> Interests { get; set; } = new List<string>();
        public string Language { get; set; } = string.Empty;
        public bool EmailNotifications { get; set; }
        public bool CourseReminders { get; set; }
    }

    // DTO for admin user management
    public class AdminUserDto : UserDto
    {
        public string Phone { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string Bio { get; set; }
        public int EnrollmentCount { get; set; }
        public DateTime LastLoginDate { get; set; }
        public UserPreferencesDto Preferences { get; set; }
    }

    // DTO for admin user creation/update
    public class AdminCreateUserRequest : CreateUserRequest
    {
        public string Phone { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string Bio { get; set; }
        public bool EmailNotifications { get; set; } = true;
        public bool CourseReminders { get; set; } = true;
    }

    // DTO for bulk user operations
    public class BulkUserOperationRequest
    {
        public List<int> UserIds { get; set; } = new List<int>();
        public string Operation { get; set; } = string.Empty; // "activate", "deactivate", etc.
    }

    // DTO for user search requests
    public class UserSearchRequest
    {
        public string SearchTerm { get; set; } = string.Empty;
        public string UserType { get; set; } = string.Empty;
        public bool? IsActive { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;
    }

    // DTO for user search responses
    public class UserSearchResponse
    {
        public List<AdminUserDto> Users { get; set; } = new List<AdminUserDto>();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}
