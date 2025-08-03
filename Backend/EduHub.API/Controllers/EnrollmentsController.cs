using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using EduHub.API.Data;
using EduHub.API.Models;
using EduHub.API.DTOs;
using System.Security.Claims;

namespace EduHub.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EnrollmentsController : ControllerBase
    {
        private readonly EduHubDbContext _context;

        public EnrollmentsController(EduHubDbContext context)
        {
            _context = context;
        }

        // Helper method to get current user ID from JWT token
        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (int.TryParse(userIdClaim, out int userId))
            {
                return userId;
            }
            return null;
        }

        // GET: api/enrollments
        [HttpGet]
        // [Authorize] // Temporarily disabled for testing
        public async Task<ActionResult<IEnumerable<EnrollmentDto>>> GetEnrollments()
        {
            try
            {
                var enrollments = await _context.Enrollments
                    .Include(e => e.User)
                    .Include(e => e.Course)
                    .OrderByDescending(e => e.EnrollmentDate)
                    .Select(e => new EnrollmentDto
                    {
                        Id = e.Id,
                        UserId = e.UserId,
                        CourseId = e.CourseId,
                        UserName = e.User.Name ?? "Unknown User",
                        UserEmail = e.User.Email ?? "No Email",
                        CourseTitle = e.Course.Title ?? "Unknown Course",
                        CourseCategory = e.Course.Category ?? "General",
                        EnrollmentDate = e.EnrollmentDate,
                        Status = e.Status.ToString(),
                        Progress = e.Progress,
                        CompletionDate = e.CompletionDate,
                        CoursePrice = e.Course.Price,
                        CourseDuration = e.Course.Duration.ToString() + " hours"
                    })
                    .ToListAsync();

                return Ok(enrollments);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }

        [HttpGet("user/{userId}")]
        public async Task<ActionResult<IEnumerable<EnrollmentDto>>> GetUserEnrollments(int userId)
        {
            var enrollments = await _context.Enrollments
                .Include(e => e.Course)
                .Where(e => e.UserId == userId)
                .Select(e => new EnrollmentDto
                {
                    Id = e.Id,
                    UserId = e.UserId,
                    CourseId = e.CourseId,
                    CourseTitle = e.Course.Title,
                    EnrollmentDate = e.EnrollmentDate,
                    Status = e.Status.ToString(),
                    Progress = e.Progress
                })
                .ToListAsync();

            return Ok(enrollments);
        }





        private bool EnrollmentExists(int id)
        {
            return _context.Enrollments.Any(e => e.Id == id);
        }

        // Admin-specific endpoints
        
        // POST: api/enrollments (Admin CRUD)
        [HttpPost]
        // [Authorize] // Temporarily disabled for testing
        public async Task<ActionResult<EnrollmentDto>> CreateEnrollment([FromBody] CreateEnrollmentRequest request)
        {
            try
            {
                // Check if user is already enrolled
                var existingEnrollment = await _context.Enrollments
                    .FirstOrDefaultAsync(e => e.UserId == request.UserId && e.CourseId == request.CourseId);

                if (existingEnrollment != null)
                {
                    return BadRequest(new { message = "User is already enrolled in this course" });
                }

                // Parse the status string to enum
                if (!Enum.TryParse<EnrollmentStatus>(request.Status, true, out var enrollmentStatus))
                {
                    enrollmentStatus = EnrollmentStatus.Active; // Default to Active if parsing fails
                }

                var enrollment = new Enrollment
                {
                    UserId = request.UserId,
                    CourseId = request.CourseId,
                    EnrollmentDate = DateTime.Now,
                    Status = enrollmentStatus,
                    Progress = request.Progress
                };

                _context.Enrollments.Add(enrollment);
                await _context.SaveChangesAsync();

                // Load the enrollment with related data
                var enrollmentDto = await _context.Enrollments
                    .Include(e => e.User)
                    .Include(e => e.Course)
                    .Where(e => e.Id == enrollment.Id)
                    .Select(e => new EnrollmentDto
                    {
                        Id = e.Id,
                        UserId = e.UserId,
                        CourseId = e.CourseId,
                        UserName = e.User.Name ?? "Unknown User",
                        UserEmail = e.User.Email ?? "No Email",
                        CourseTitle = e.Course.Title ?? "Unknown Course",
                        CourseCategory = e.Course.Category ?? "General",
                        EnrollmentDate = e.EnrollmentDate,
                        Status = e.Status.ToString(),
                        Progress = e.Progress,
                        CompletionDate = e.CompletionDate,
                        CoursePrice = e.Course.Price,
                        CourseDuration = e.Course.Duration.ToString() + " hours"
                    })
                    .FirstOrDefaultAsync();

                return CreatedAtAction(nameof(GetEnrollments), new { id = enrollment.Id }, enrollmentDto);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }

        // PUT: api/enrollments/admin/{id} (Admin CRUD)
        [HttpPut("admin/{id}")]
        // [Authorize] // Temporarily disabled for testing
        public async Task<IActionResult> UpdateEnrollment(int id, [FromBody] UpdateEnrollmentRequest request)
        {
            try
            {
                var enrollment = await _context.Enrollments.FindAsync(id);
                if (enrollment == null)
                {
                    return NotFound();
                }

                // Parse the status string to enum
                if (!Enum.TryParse<EnrollmentStatus>(request.Status, true, out var enrollmentStatus))
                {
                    enrollmentStatus = EnrollmentStatus.Active; // Default to Active if parsing fails
                }

                enrollment.UserId = request.UserId;
                enrollment.CourseId = request.CourseId;
                enrollment.Status = enrollmentStatus;
                enrollment.Progress = request.Progress;
                enrollment.CompletionDate = request.CompletionDate;

                _context.Entry(enrollment).State = EntityState.Modified;
                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }

        // DELETE: api/enrollments/admin/{id} (Admin CRUD)
        [HttpDelete("admin/{id}")]
        // [Authorize] // Temporarily disabled for testing
        public async Task<IActionResult> DeleteEnrollment(int id)
        {
            try
            {
                var enrollment = await _context.Enrollments.FindAsync(id);
                if (enrollment == null)
                {
                    return NotFound();
                }

                _context.Enrollments.Remove(enrollment);
                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateEnrollmentStatus(int id, [FromBody] UpdateStatusRequest request)
        {
            var enrollment = await _context.Enrollments.FindAsync(id);
            if (enrollment == null)
            {
                return NotFound();
            }

            if (Enum.TryParse<EnrollmentStatus>(request.Status, true, out var status))
            {
                enrollment.Status = status;
                
                if (status == EnrollmentStatus.Completed && enrollment.CompletionDate == null)
                {
                    enrollment.CompletionDate = DateTime.Now;
                    enrollment.Progress = 100;
                }
                
                await _context.SaveChangesAsync();
                return Ok(new { message = "Enrollment status updated successfully" });
            }

            return BadRequest(new { message = "Invalid status value" });
        }

        [HttpPut("{id}/progress")]
        public async Task<IActionResult> UpdateEnrollmentProgress(int id, [FromBody] UpdateProgressRequest request)
        {
            var enrollment = await _context.Enrollments.FindAsync(id);
            if (enrollment == null)
            {
                return NotFound();
            }

            enrollment.Progress = Math.Max(0, Math.Min(100, request.Progress));
            
            if (enrollment.Progress == 100 && enrollment.Status == EnrollmentStatus.Active)
            {
                enrollment.Status = EnrollmentStatus.Completed;
                enrollment.CompletionDate = DateTime.Now;
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Progress updated successfully" });
        }

        [HttpPost("{id}/certificate")]
        public async Task<IActionResult> IssueCertificate(int id)
        {
            var enrollment = await _context.Enrollments
                .Include(e => e.User)
                .Include(e => e.Course)
                .FirstOrDefaultAsync(e => e.Id == id);

            if (enrollment == null)
            {
                return NotFound();
            }

            if (enrollment.Status != EnrollmentStatus.Completed)
            {
                return BadRequest(new { message = "Certificate can only be issued for completed enrollments" });
            }

            // Here you would typically generate and store the certificate
            // For now, we'll just return a success message
            return Ok(new { 
                message = "Certificate issued successfully",
                certificateInfo = new {
                    studentName = enrollment.User.Name,
                    courseName = enrollment.Course.Title,
                    completionDate = enrollment.CompletionDate,
                    issueDate = DateTime.Now
                }
            });
        }

        [HttpGet("{id}/details")]
        public async Task<ActionResult<EnrollmentDetailsDto>> GetEnrollmentDetails(int id)
        {
            var enrollment = await _context.Enrollments
                .Include(e => e.User)
                .Include(e => e.Course)
                .FirstOrDefaultAsync(e => e.Id == id);

            if (enrollment == null)
            {
                return NotFound();
            }

            var details = new EnrollmentDetailsDto
            {
                Id = enrollment.Id,
                UserId = enrollment.UserId,
                CourseId = enrollment.CourseId,
                UserName = enrollment.User.Name,
                UserEmail = enrollment.User.Email,
                CourseTitle = enrollment.Course.Title,
                CourseDescription = enrollment.Course.Description,
                EnrollmentDate = enrollment.EnrollmentDate,
                Status = enrollment.Status.ToString(),
                Progress = enrollment.Progress,
                CompletionDate = enrollment.CompletionDate
            };

            return Ok(details);
        }



        // GET: api/enrollments/stats
        [HttpGet("stats")]
        // [Authorize] // Temporarily disabled for testing
        public async Task<ActionResult<EnrollmentStatsDto>> GetEnrollmentStats()
        {
            try
            {
                var totalEnrollments = await _context.Enrollments.CountAsync();
                var activeEnrollments = await _context.Enrollments.CountAsync(e => e.Status == EnrollmentStatus.Active);
                var completedEnrollments = await _context.Enrollments.CountAsync(e => e.Status == EnrollmentStatus.Completed);
                var droppedEnrollments = await _context.Enrollments.CountAsync(e => e.Status == EnrollmentStatus.Dropped);
                var suspendedEnrollments = await _context.Enrollments.CountAsync(e => e.Status == EnrollmentStatus.Suspended);

                var averageProgress = totalEnrollments > 0 
                    ? await _context.Enrollments.AverageAsync(e => (double)e.Progress)
                    : 0;

                var currentMonth = DateTime.Now.Month;
                var currentYear = DateTime.Now.Year;
                var enrollmentsThisMonth = await _context.Enrollments
                    .CountAsync(e => e.EnrollmentDate.Month == currentMonth && e.EnrollmentDate.Year == currentYear);

                var completionsThisMonth = await _context.Enrollments
                    .CountAsync(e => e.CompletionDate.HasValue && 
                               e.CompletionDate.Value.Month == currentMonth && 
                               e.CompletionDate.Value.Year == currentYear);

                var stats = new EnrollmentStatsDto
                {
                    TotalEnrollments = totalEnrollments,
                    ActiveEnrollments = activeEnrollments,
                    CompletedEnrollments = completedEnrollments,
                    DroppedEnrollments = droppedEnrollments,
                    SuspendedEnrollments = suspendedEnrollments,
                    AverageProgress = Math.Round(averageProgress, 2),
                    EnrollmentsThisMonth = enrollmentsThisMonth,
                    CompletionsThisMonth = completionsThisMonth
                };

                return Ok(stats);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }
    }

    // Request DTOs for admin operations
    public class CreateEnrollmentRequest
    {
        public int UserId { get; set; }
        public int CourseId { get; set; }
        public string Status { get; set; } = "Active";
        public int Progress { get; set; } = 0;
    }

    public class UpdateEnrollmentRequest
    {
        public int UserId { get; set; }
        public int CourseId { get; set; }
        public string Status { get; set; } = string.Empty;
        public int Progress { get; set; }
        public DateTime? CompletionDate { get; set; }
    }

    public class EnrollmentStatsDto
    {
        public int TotalEnrollments { get; set; }
        public int ActiveEnrollments { get; set; }
        public int CompletedEnrollments { get; set; }
        public int DroppedEnrollments { get; set; }
        public int SuspendedEnrollments { get; set; }
        public double AverageProgress { get; set; }
        public int EnrollmentsThisMonth { get; set; }
        public int CompletionsThisMonth { get; set; }
    }

    public class UpdateStatusRequest
    {
        public string Status { get; set; } = string.Empty;
    }

    public class UpdateProgressRequest
    {
        public int Progress { get; set; }
    }

    public class EnrollmentDetailsDto
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int CourseId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string UserEmail { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public string CourseDescription { get; set; } = string.Empty;
        public DateTime EnrollmentDate { get; set; }
        public string Status { get; set; } = string.Empty;
        public int Progress { get; set; }
        public DateTime? CompletionDate { get; set; }
    }
}
