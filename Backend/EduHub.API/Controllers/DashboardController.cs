using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EduHub.API.Data;
using EduHub.API.Models;

namespace EduHub.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly EduHubDbContext _context;

        public DashboardController(EduHubDbContext context)
        {
            _context = context;
        }

        // GET: api/dashboard/overview - Get dashboard overview statistics
        [HttpGet("overview")]
        public async Task<ActionResult> GetDashboardOverview()
        {
            try
            {
                // User statistics
                var totalUsers = await _context.Users.CountAsync();
                var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
                var newUsersThisMonth = await _context.Users
                    .CountAsync(u => u.RegistrationDate >= DateTime.Now.AddDays(-30));
                var adminUsers = await _context.Users.CountAsync(u => u.UserType == UserType.Admin);
                var teacherUsers = await _context.Users.CountAsync(u => u.UserType == UserType.Teacher);
                var studentUsers = await _context.Users.CountAsync(u => u.UserType == UserType.Student);

                // Course statistics
                var totalCourses = await _context.Courses.CountAsync();
                var activeCourses = await _context.Courses.CountAsync(c => c.IsActive);
                var newCoursesThisMonth = await _context.Courses
                    .CountAsync(c => c.CreatedDate >= DateTime.Now.AddDays(-30));

                // Enrollment statistics
                var totalEnrollments = await _context.Enrollments.CountAsync();
                var activeEnrollments = await _context.Enrollments
                    .CountAsync(e => e.Status == EnrollmentStatus.Active);
                var completedEnrollments = await _context.Enrollments
                    .CountAsync(e => e.Status == EnrollmentStatus.Completed);
                var newEnrollmentsThisWeek = await _context.Enrollments
                    .CountAsync(e => e.EnrollmentDate >= DateTime.Now.AddDays(-7));



                // Revenue statistics (from course prices and enrollments)
                decimal totalRevenue = 0;
                decimal revenueThisMonth = 0;
                
                try
                {
                    var enrollmentsWithCourses = await _context.Enrollments
                        .Include(e => e.Course)
                        .Where(e => e.Course != null && e.Course.Price > 0)
                        .ToListAsync();
                    
                    totalRevenue = enrollmentsWithCourses.Sum(e => e.Course.Price);
                    
                    var thisMonthEnrollments = enrollmentsWithCourses
                        .Where(e => e.EnrollmentDate >= DateTime.Now.AddDays(-30))
                        .ToList();
                    
                    revenueThisMonth = thisMonthEnrollments.Sum(e => e.Course.Price);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Revenue calculation error: {ex.Message}");
                    // Keep default values of 0
                }

                var overview = new
                {
                    Users = new
                    {
                        Total = totalUsers,
                        Active = activeUsers,
                        NewThisMonth = newUsersThisMonth,
                        Admins = adminUsers,
                        Teachers = teacherUsers,
                        Students = studentUsers
                    },
                    Courses = new
                    {
                        Total = totalCourses,
                        Active = activeCourses,
                        NewThisMonth = newCoursesThisMonth
                    },
                    Enrollments = new
                    {
                        Total = totalEnrollments,
                        Active = activeEnrollments,
                        Completed = completedEnrollments,
                        NewThisWeek = newEnrollmentsThisWeek
                    },

                    Revenue = new
                    {
                        Total = totalRevenue,
                        ThisMonth = revenueThisMonth
                    }
                };

                return Ok(overview);
            }
            catch (Exception ex)
            {
                // Log the full exception for debugging
                Console.WriteLine($"Dashboard Overview Error: {ex.Message}");
                Console.WriteLine($"Stack Trace: {ex.StackTrace}");
                return StatusCode(500, new { message = "Error retrieving dashboard overview", error = ex.Message, stackTrace = ex.StackTrace });
            }
        }

        // GET: api/dashboard/recent-activity - Get recent activity across the platform
        [HttpGet("recent-activity")]
        public async Task<ActionResult> GetRecentActivity()
        {
            try
            {
                var activities = new List<object>();

                // Recent user registrations
                var recentUsers = await _context.Users
                    .OrderByDescending(u => u.RegistrationDate)
                    .Take(5)
                    .Select(u => new
                    {
                        Type = "user_registration",
                        Title = $"New user registered: {u.Name}",
                        Description = $"{u.Email} joined as {u.UserType}",
                        Date = u.RegistrationDate,
                        Icon = "fas fa-user-plus",
                        Color = "success"
                    })
                    .ToListAsync();

                // Recent course creations
                var recentCourses = await _context.Courses
                    .OrderByDescending(c => c.CreatedDate)
                    .Take(5)
                    .Select(c => new
                    {
                        Type = "course_creation",
                        Title = $"New course created: {c.Title}",
                        Description = $"Category: {c.Category}, Price: ${c.Price}",
                        Date = c.CreatedDate,
                        Icon = "fas fa-book",
                        Color = "primary"
                    })
                    .ToListAsync();

                // Recent enrollments
                var recentEnrollments = await _context.Enrollments
                    .Include(e => e.User)
                    .Include(e => e.Course)
                    .OrderByDescending(e => e.EnrollmentDate)
                    .Take(5)
                    .Select(e => new
                    {
                        Type = "enrollment",
                        Title = $"New enrollment: {e.User.Name}",
                        Description = $"Enrolled in {e.Course.Title}",
                        Date = e.EnrollmentDate,
                        Icon = "fas fa-graduation-cap",
                        Color = "info"
                    })
                    .ToListAsync();



                // Combine and sort all activities
                activities.AddRange(recentUsers);
                activities.AddRange(recentCourses);
                activities.AddRange(recentEnrollments);


                var sortedActivities = activities
                    .OrderByDescending(a => (DateTime)a.GetType().GetProperty("Date")!.GetValue(a)!)
                    .Take(15)
                    .ToList();

                return Ok(sortedActivities);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error retrieving recent activity", error = ex.Message });
            }
        }

        // GET: api/dashboard/popular-courses - Get most popular courses by enrollment
        [HttpGet("popular-courses")]
        public async Task<ActionResult> GetPopularCourses()
        {
            try
            {
                var popularCourses = await _context.Courses
                    .Include(c => c.Enrollments)
                    .Include(c => c.Instructor)
                    .Where(c => c.IsActive)
                    .Select(c => new
                    {
                        c.Id,
                        c.Title,
                        c.Category,
                        c.Price,
                        InstructorName = c.Instructor.Name,
                        EnrollmentCount = c.Enrollments.Count,
                        ActiveEnrollments = c.Enrollments.Count(e => e.Status == EnrollmentStatus.Active),
                        CompletedEnrollments = c.Enrollments.Count(e => e.Status == EnrollmentStatus.Completed),
                        Revenue = c.Enrollments.Count * c.Price
                    })
                    .OrderByDescending(c => c.EnrollmentCount)
                    .Take(10)
                    .ToListAsync();

                return Ok(popularCourses);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error retrieving popular courses", error = ex.Message });
            }
        }

        // GET: api/dashboard/enrollment-trends - Get enrollment trends over time
        [HttpGet("enrollment-trends")]
        public async Task<ActionResult> GetEnrollmentTrends()
        {
            try
            {
                var thirtyDaysAgo = DateTime.Now.AddDays(-30);
                
                var enrollmentTrends = await _context.Enrollments
                    .Where(e => e.EnrollmentDate >= thirtyDaysAgo)
                    .GroupBy(e => e.EnrollmentDate.Date)
                    .Select(g => new
                    {
                        Date = g.Key,
                        Count = g.Count()
                    })
                    .OrderBy(x => x.Date)
                    .ToListAsync();

                // Fill in missing dates with 0 enrollments
                var allDates = new List<object>();
                for (var date = thirtyDaysAgo.Date; date <= DateTime.Now.Date; date = date.AddDays(1))
                {
                    var enrollment = enrollmentTrends.FirstOrDefault(e => e.Date == date);
                    allDates.Add(new
                    {
                        Date = date.ToString("yyyy-MM-dd"),
                        Count = enrollment?.Count ?? 0
                    });
                }

                return Ok(allDates);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error retrieving enrollment trends", error = ex.Message });
            }
        }

        // GET: api/dashboard/user-growth - Get user growth over time
        [HttpGet("user-growth")]
        public async Task<ActionResult> GetUserGrowth()
        {
            try
            {
                var sixMonthsAgo = DateTime.Now.AddMonths(-6);
                
                var userGrowth = await _context.Users
                    .Where(u => u.RegistrationDate >= sixMonthsAgo)
                    .GroupBy(u => new { u.RegistrationDate.Year, u.RegistrationDate.Month })
                    .Select(g => new
                    {
                        Year = g.Key.Year,
                        Month = g.Key.Month,
                        Count = g.Count(),
                        Students = g.Count(u => u.UserType == UserType.Student),
                        Teachers = g.Count(u => u.UserType == UserType.Teacher)
                    })
                    .OrderBy(x => x.Year).ThenBy(x => x.Month)
                    .ToListAsync();

                return Ok(userGrowth);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error retrieving user growth", error = ex.Message });
            }
        }

        // GET: api/dashboard/top-instructors - Get top instructors by course count and enrollments
        [HttpGet("top-instructors")]
        public async Task<ActionResult> GetTopInstructors()
        {
            try
            {
                var topInstructors = await _context.Users
                    .Where(u => u.UserType == UserType.Teacher || u.UserType == UserType.Admin)
                    .Select(u => new
                    {
                        u.Id,
                        u.Name,
                        u.Email,
                        CourseCount = _context.Courses.Count(c => c.InstructorId == u.Id && c.IsActive),
                        TotalEnrollments = _context.Courses
                            .Where(c => c.InstructorId == u.Id)
                            .SelectMany(c => c.Enrollments)
                            .Count(),
                        TotalRevenue = _context.Courses
                            .Where(c => c.InstructorId == u.Id)
                            .SelectMany(c => c.Enrollments)
                            .Sum(e => e.Course.Price)
                    })
                    .Where(i => i.CourseCount > 0)
                    .OrderByDescending(i => i.TotalEnrollments)
                    .Take(10)
                    .ToListAsync();

                return Ok(topInstructors);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error retrieving top instructors", error = ex.Message });
            }
        }
    }
}
