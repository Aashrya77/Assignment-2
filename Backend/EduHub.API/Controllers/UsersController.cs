using Microsoft.AspNetCore.Mvc;
using EduHub.API.Services;
using EduHub.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using System.Linq;

namespace EduHub.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;

        public UsersController(IUserService userService)
        {
            _userService = userService;
        }

        // GET: api/users
        [HttpGet]
        // [Authorize(Roles = "Admin")] // Temporarily disabled for testing
        public async Task<ActionResult<IEnumerable<UserDto>>> GetAllUsers()
        {
            var users = await _userService.GetAllUsersAsync();
            return Ok(users);
        }

        // GET: api/users/{id}
        [HttpGet("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<UserDto>> GetUser(int id)
        {
            var user = await _userService.GetUserByIdAsync(id);
            
            if (user == null)
            {
                return NotFound(new { message = "User not found" });
            }

            return Ok(user);
        }

        // GET: api/users/profile - Get current user's profile
        [HttpGet("profile")]
        [Authorize]
        public async Task<ActionResult<UserProfileDto>> GetCurrentUserProfile()
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "User not authenticated" });
            }

            var profile = await _userService.GetUserProfileAsync(userId.Value);
            if (profile == null)
            {
                return NotFound(new { message = "Profile not found" });
            }

            return Ok(profile);
        }

        // PUT: api/users/profile - Update current user's profile
        [HttpPut("profile")]
        [Authorize]
        public async Task<ActionResult<UserResponse>> UpdateProfile([FromBody] UpdateProfileRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "User not authenticated" });
            }

            try
            {
                var result = await _userService.UpdateProfileAsync(userId.Value, request);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new UserResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
        }

        // POST: api/users/change-password - Change current user's password
        [HttpPost("change-password")]
        [Authorize]
        public async Task<ActionResult<UserResponse>> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "User not authenticated" });
            }

            try
            {
                var result = await _userService.ChangePasswordAsync(userId.Value, request);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new UserResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
        }

        // GET: api/users/preferences - Get current user's preferences
        [HttpGet("preferences")]
        [Authorize]
        public async Task<ActionResult<UserPreferencesDto>> GetUserPreferences()
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "User not authenticated" });
            }

            var preferences = await _userService.GetUserPreferencesAsync(userId.Value);
            return Ok(preferences);
        }

        // PUT: api/users/preferences - Update current user's preferences
        [HttpPut("preferences")]
        [Authorize]
        public async Task<ActionResult<UserResponse>> UpdatePreferences([FromBody] UpdatePreferencesRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "User not authenticated" });
            }

            try
            {
                var result = await _userService.UpdatePreferencesAsync(userId.Value, request);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new UserResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
        }

        // POST: api/users
        [HttpPost]
        // [Authorize(Roles = "Admin")] // Temporarily disabled for testing
        public async Task<ActionResult<UserDto>> CreateUser([FromBody] CreateUserRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var user = await _userService.CreateUserAsync(request);
                return CreatedAtAction(nameof(GetUser), new { id = user.Id }, user);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // POST: api/users/admin - Create user with extended admin fields
        [HttpPost("admin")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<UserResponse>> CreateUserAdmin([FromBody] AdminCreateUserRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var result = await _userService.CreateUserAdminAsync(request);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new UserResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
        }

        // PUT: api/users/{id}
        [HttpPut("{id}")]
        // [Authorize(Roles = "Admin")] // Temporarily disabled for testing
        public async Task<ActionResult<UserDto>> UpdateUser(int id, [FromBody] UpdateUserRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var user = await _userService.UpdateUserAsync(id, request);
                if (user == null)
                {
                    return NotFound(new { message = "User not found" });
                }
                return Ok(user);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // DELETE: api/users/{id}
        [HttpDelete("{id}")]
        // [Authorize(Roles = "Admin")] // Temporarily disabled for testing
        public async Task<ActionResult> DeleteUser(int id)
        {
            try
            {
                var result = await _userService.DeleteUserAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "User not found" });
                }
                return NoContent();
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // GET: api/users/admin/detailed - Get all users with detailed info (admin only)
        [HttpGet("admin/detailed")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<IEnumerable<AdminUserDto>>> GetAllUsersDetailed()
        {
            var users = await _userService.GetAllUsersDetailedAsync();
            return Ok(users);
        }

        // GET: api/users/admin/stats - Get user statistics (admin only)
        [HttpGet("admin/stats")]
        // [Authorize(Roles = "Admin")] // Temporarily disabled for testing
        public async Task<ActionResult<object>> GetUserStats()
        {
            var stats = await _userService.GetUserStatsAsync();
            return Ok(stats);
        }

        // POST: api/users/admin/bulk-operation - Bulk operations on users (admin only)
        [HttpPost("admin/bulk-operation")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<UserResponse>> BulkUserOperation([FromBody] BulkUserOperationRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var result = await _userService.BulkUserOperationAsync(request);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new UserResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
        }

        // GET: api/users/search - Search users with filters (admin only)
        [HttpGet("search")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<UserSearchResponse>> SearchUsers([FromQuery] UserSearchRequest request)
        {
            var result = await _userService.SearchUsersAsync(request);
            return Ok(result);
        }

        // Helper method to get current user ID from JWT token
        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (userIdClaim != null && int.TryParse(userIdClaim.Value, out int userId))
            {
                return userId;
            }
            return null;
        }

        // Helper method to get current user role
        private string GetCurrentUserRole()
        {
            return User.FindFirst(ClaimTypes.Role)?.Value;
        }

        // Helper method to check if current user is admin
        private bool IsCurrentUserAdmin()
        {
            return User.IsInRole("Admin");
        }
    }
}
