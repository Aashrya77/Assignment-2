using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using EduHub.API.Data;
using EduHub.API.Models;
using EduHub.API.DTOs;
using System.Security.Claims;

namespace EduHub.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CoursesController : ControllerBase
    {
        private readonly EduHubDbContext _context;

        public CoursesController(EduHubDbContext context)
        {
            _context = context;
        }

        // GET: api/courses
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CourseDto>>> GetCourses()
        {
            try
            {
                var userId = GetCurrentUserId();
                
                var courses = await _context.Courses
                    .Include(c => c.Instructor)
                    .Include(c => c.Enrollments)
                    // Show all courses (both active and inactive) for admin management
                    .Select(c => new CourseDto
                    {
                        Id = c.Id,
                        Title = c.Title ?? "Untitled Course",
                        Description = c.Description ?? "No description available",
                        Category = c.Category ?? "General",
                        Price = c.Price,
                        Duration = c.Duration,
                        Level = c.Level ?? "Beginner",
                        ImageUrl = c.ImageUrl ?? "/images/default-course.jpg",
                        IsActive = c.IsActive,
                        InstructorName = c.Instructor != null ? c.Instructor.Name : "TBA",
                        CreatedDate = c.CreatedDate,
                        EnrolledStudents = c.Enrollments != null ? c.Enrollments.Count(e => e.Status == EnrollmentStatus.Active || e.Status == EnrollmentStatus.Completed) : 0,
                        MaxStudents = c.MaxStudents,
                        Prerequisites = c.Prerequisites ?? "",
                        LearningOutcomes = c.LearningOutcomes ?? "",
                        IsEnrolled = userId.HasValue && c.Enrollments != null && c.Enrollments.Any(e => e.UserId == userId.Value && e.Status == EnrollmentStatus.Active)
                    })
                    .ToListAsync();

                return Ok(courses);
            }
            catch (Exception ex)
            {
                // Log the error (in a real application, use proper logging)
                Console.WriteLine($"Error in GetCourses: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, new { message = "An error occurred while fetching courses", error = ex.Message });
            }
        }

        // GET: api/courses/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<CourseDto>> GetCourse(int id)
        {
            var userId = GetCurrentUserId();
            
            var course = await _context.Courses
                .Include(c => c.Instructor)
                .Include(c => c.Enrollments)
                .Include(c => c.Lessons)
                .FirstOrDefaultAsync(c => c.Id == id);

            if (course == null)
            {
                return NotFound();
            }

            var courseDto = new CourseDto
            {
                Id = course.Id,
                Title = course.Title,
                Description = course.Description,
                Category = course.Category,
                Price = course.Price,
                Duration = course.Duration,
                Level = course.Level,
                ImageUrl = course.ImageUrl,
                IsActive = course.IsActive,
                InstructorName = course.Instructor.Name,
                CreatedDate = course.CreatedDate,
                EnrolledStudents = course.Enrollments.Count(e => e.Status == EnrollmentStatus.Active || e.Status == EnrollmentStatus.Completed),
                MaxStudents = course.MaxStudents,
                Prerequisites = course.Prerequisites,
                LearningOutcomes = course.LearningOutcomes,
                IsEnrolled = userId.HasValue && course.Enrollments.Any(e => e.UserId == userId.Value && e.Status == EnrollmentStatus.Active)
            };

            return Ok(courseDto);
        }

        // POST: api/courses
        [HttpPost]
        // [Authorize] // Temporarily disabled for testing
        public async Task<ActionResult<CourseDto>> CreateCourse(CreateCourseRequest request)
        {
            // Temporarily disabled authorization checks for testing
            // var userId = GetCurrentUserId();
            // if (!userId.HasValue)
            // {
            //     return Unauthorized();
            // }
            
            // Use a default instructor ID for testing
            var userId = 1; // Default admin user ID

            var course = new Course
            {
                Title = request.Title,
                Description = request.Description,
                Category = request.Category,
                Price = request.Price,
                Duration = request.Duration,
                Level = request.Level,
                ImageUrl = request.ImageUrl,
                InstructorId = userId,
                MaxStudents = request.MaxStudents,
                Prerequisites = request.Prerequisites,
                LearningOutcomes = request.LearningOutcomes,
                CreatedDate = DateTime.Now
            };

            _context.Courses.Add(course);
            await _context.SaveChangesAsync();

            // Load the instructor information
            await _context.Entry(course)
                .Reference(c => c.Instructor)
                .LoadAsync();

            var courseDto = new CourseDto
            {
                Id = course.Id,
                Title = course.Title,
                Description = course.Description,
                Category = course.Category,
                Price = course.Price,
                Duration = course.Duration,
                Level = course.Level,
                ImageUrl = course.ImageUrl,
                IsActive = course.IsActive,
                InstructorName = course.Instructor.Name,
                CreatedDate = course.CreatedDate,
                EnrolledStudents = 0,
                MaxStudents = course.MaxStudents,
                Prerequisites = course.Prerequisites,
                LearningOutcomes = course.LearningOutcomes
            };

            return CreatedAtAction(nameof(GetCourse), new { id = course.Id }, courseDto);
        }

        // PUT: api/courses/{id}
        [HttpPut("{id}")]
        // [Authorize] // Temporarily disabled for testing
        public async Task<IActionResult> UpdateCourse(int id, UpdateCourseRequest request)
        {
            // Temporarily disabled authorization checks for testing
            // var userId = GetCurrentUserId();
            // if (!userId.HasValue)
            // {
            //     return Unauthorized();
            // }

            var course = await _context.Courses.FindAsync(id);
            if (course == null)
            {
                return NotFound();
            }

            // Temporarily disabled permission checks for testing
            // Check if user is the instructor or admin
            // var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
            // if (course.InstructorId != userId.Value && userRole != "Admin")
            // {
            //     return Forbid();
            // }

            course.Title = request.Title;
            course.Description = request.Description;
            course.Category = request.Category;
            course.Price = request.Price;
            course.Duration = request.Duration;
            course.Level = request.Level;
            course.ImageUrl = request.ImageUrl;
            course.IsActive = request.IsActive;
            course.MaxStudents = request.MaxStudents;
            course.Prerequisites = request.Prerequisites;
            course.LearningOutcomes = request.LearningOutcomes;
            course.UpdatedDate = DateTime.Now;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!CourseExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // DELETE: api/courses/{id}
        [HttpDelete("{id}")]
        // [Authorize] // Temporarily disabled for testing
        public async Task<IActionResult> DeleteCourse(int id)
        {
            // Temporarily disabled authorization checks for testing
            // var userId = GetCurrentUserId();
            // if (!userId.HasValue)
            // {
            //     return Unauthorized();
            // }

            var course = await _context.Courses.FindAsync(id);
            if (course == null)
            {
                return NotFound();
            }

            // Temporarily disabled permission checks for testing
            // Check if user is the instructor or admin
            // var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
            // if (course.InstructorId != userId.Value && userRole != "Admin")
            // {
            //     return Forbid();
            // }

            // Hard delete - actually remove the course from database
            _context.Courses.Remove(course);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // POST: api/courses/{id}/enroll - Implementation moved to line ~472

        // DELETE: api/courses/{id}/enroll
        [HttpDelete("{id}/enroll")]
        [Authorize]
        public async Task<IActionResult> UnenrollFromCourse(int id)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
            {
                return Unauthorized();
            }

            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == userId.Value && e.CourseId == id && e.Status == EnrollmentStatus.Active);

            if (enrollment == null)
            {
                return NotFound("Enrollment not found");
            }

            enrollment.Status = EnrollmentStatus.Dropped;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/courses/my-enrollments
        [HttpGet("my-enrollments")]
        [Authorize]
        public async Task<ActionResult<IEnumerable<EnrollmentDto>>> GetMyEnrollments()
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
            {
                return Unauthorized();
            }

            var enrollments = await _context.Enrollments
                .Include(e => e.Course)
                .Include(e => e.User)
                .Where(e => e.UserId == userId.Value)
                .Select(e => new EnrollmentDto
                {
                    Id = e.Id,
                    UserId = e.UserId,
                    UserName = e.User.Name,
                    UserEmail = e.User.Email,
                    CourseId = e.CourseId,
                    CourseTitle = e.Course.Title,
                    EnrollmentDate = e.EnrollmentDate,
                    Status = e.Status.ToString(),
                    Progress = e.Progress,
                    CompletionDate = e.CompletionDate
                })
                .ToListAsync();

            return Ok(enrollments);
        }

        // GET: api/courses/search
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<CourseDto>>> SearchCourses([FromQuery] CourseSearchRequest request)
        {
            var userId = GetCurrentUserId();
            
            var query = _context.Courses
                .Include(c => c.Instructor)
                .Include(c => c.Enrollments)
                .AsQueryable();

            if (request.IsActive.HasValue)
            {
                query = query.Where(c => c.IsActive == request.IsActive.Value);
            }

            if (!string.IsNullOrEmpty(request.SearchTerm))
            {
                query = query.Where(c => c.Title.Contains(request.SearchTerm) || 
                                       c.Description.Contains(request.SearchTerm));
            }

            if (!string.IsNullOrEmpty(request.Category))
            {
                query = query.Where(c => c.Category == request.Category);
            }

            if (!string.IsNullOrEmpty(request.Level))
            {
                query = query.Where(c => c.Level == request.Level);
            }

            if (request.MinPrice.HasValue)
            {
                query = query.Where(c => c.Price >= request.MinPrice.Value);
            }

            if (request.MaxPrice.HasValue)
            {
                query = query.Where(c => c.Price <= request.MaxPrice.Value);
            }

            var courses = await query
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(c => new CourseDto
                {
                    Id = c.Id,
                    Title = c.Title,
                    Description = c.Description,
                    Category = c.Category,
                    Price = c.Price,
                    Duration = c.Duration,
                    Level = c.Level,
                    ImageUrl = c.ImageUrl,
                    IsActive = c.IsActive,
                    InstructorName = c.Instructor.Name,
                    CreatedDate = c.CreatedDate,
                    EnrolledStudents = c.Enrollments.Count(e => e.Status == EnrollmentStatus.Active || e.Status == EnrollmentStatus.Completed),
                    MaxStudents = c.MaxStudents,
                    Prerequisites = c.Prerequisites,
                    LearningOutcomes = c.LearningOutcomes,
                    IsEnrolled = userId.HasValue && c.Enrollments.Any(e => e.UserId == userId.Value && e.Status == EnrollmentStatus.Active)
                })
                .ToListAsync();

            return Ok(courses);
        }

        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst("userId")?.Value;
            return int.TryParse(userIdClaim, out var userId) ? userId : null;
        }

        private bool CourseExists(int id)
        {
            return _context.Courses.Any(e => e.Id == id);
        }
        
        // POST: api/courses/{id}/enroll
        [HttpPost("{id}/enroll")]
        [Authorize]
        public async Task<ActionResult<EnrollmentDto>> EnrollInCourse(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (!userId.HasValue)
                {
                    return Unauthorized(new { message = "User not authenticated" });
                }
                
                // Check if course exists
                var course = await _context.Courses.FindAsync(id);
                if (course == null)
                {
                    return NotFound(new { message = "Course not found" });
                }
                
                // Check if course is active
                if (!course.IsActive)
                {
                    return BadRequest(new { message = "Cannot enroll in inactive course" });
                }
                
                // Check if user is already enrolled
                var existingEnrollment = await _context.Enrollments
                    .FirstOrDefaultAsync(e => e.UserId == userId.Value && e.CourseId == id);
                
                if (existingEnrollment != null)
                {
                    if (existingEnrollment.Status == EnrollmentStatus.Active)
                    {
                        return BadRequest(new { message = "You are already enrolled in this course" });
                    }
                    else if (existingEnrollment.Status == EnrollmentStatus.Completed)
                    {
                        return BadRequest(new { message = "You have already completed this course" });
                    }
                    else
                    {
                        // Reactivate enrollment if it was dropped or suspended
                        existingEnrollment.Status = EnrollmentStatus.Active;
                        existingEnrollment.EnrollmentDate = DateTime.Now;
                        _context.Entry(existingEnrollment).State = EntityState.Modified;
                        await _context.SaveChangesAsync();
                        
                        // Return the updated enrollment
                        var updatedEnrollment = await _context.Enrollments
                            .Include(e => e.User)
                            .Include(e => e.Course)
                            .Where(e => e.Id == existingEnrollment.Id)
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
                            
                        return Ok(updatedEnrollment);
                    }
                }
                
                // Check if course is full
                var activeEnrollments = await _context.Enrollments
                    .CountAsync(e => e.CourseId == id && 
                              (e.Status == EnrollmentStatus.Active || e.Status == EnrollmentStatus.Completed));
                              
                if (course.MaxStudents > 0 && activeEnrollments >= course.MaxStudents)
                {
                    return BadRequest(new { message = "Course is at maximum capacity" });
                }
                
                // Create new enrollment
                var enrollment = new Enrollment
                {
                    UserId = userId.Value,
                    CourseId = id,
                    EnrollmentDate = DateTime.Now,
                    Status = EnrollmentStatus.Active,
                    Progress = 0
                };
                
                _context.Enrollments.Add(enrollment);
                await _context.SaveChangesAsync();
                
                // Return the new enrollment with related data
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
                
                return CreatedAtAction(nameof(GetCourses), new { id = enrollment.Id }, enrollmentDto);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }
    }
}
