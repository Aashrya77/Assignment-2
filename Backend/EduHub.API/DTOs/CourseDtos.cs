using System.ComponentModel.DataAnnotations;

namespace EduHub.API.DTOs
{
    public class CourseDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public int Duration { get; set; }
        public string Level { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public string InstructorName { get; set; } = string.Empty;
        public DateTime CreatedDate { get; set; }
        public int EnrolledStudents { get; set; }
        public int MaxStudents { get; set; }
        public string Prerequisites { get; set; } = string.Empty;
        public string LearningOutcomes { get; set; } = string.Empty;
        public bool IsEnrolled { get; set; } = false; // For student view
    }

    public class CreateCourseRequest
    {
        [Required]
        [StringLength(200)]
        public string Title { get; set; } = string.Empty;
        
        [Required]
        [StringLength(2000)]
        public string Description { get; set; } = string.Empty;
        
        [Required]
        [StringLength(50)]
        public string Category { get; set; } = string.Empty;
        
        [Required]
        [Range(0, 999999.99)]
        public decimal Price { get; set; }
        
        [Required]
        [Range(1, 1000)]
        public int Duration { get; set; }
        
        [Required]
        [StringLength(20)]
        public string Level { get; set; } = string.Empty;
        
        public string ImageUrl { get; set; } = string.Empty;
        
        public int MaxStudents { get; set; } = 0;
        
        [StringLength(500)]
        public string Prerequisites { get; set; } = string.Empty;
        
        [StringLength(1000)]
        public string LearningOutcomes { get; set; } = string.Empty;
    }

    public class UpdateCourseRequest
    {
        [Required]
        [StringLength(200)]
        public string Title { get; set; } = string.Empty;
        
        [Required]
        [StringLength(2000)]
        public string Description { get; set; } = string.Empty;
        
        [Required]
        [StringLength(50)]
        public string Category { get; set; } = string.Empty;
        
        [Required]
        [Range(0, 999999.99)]
        public decimal Price { get; set; }
        
        [Required]
        [Range(1, 1000)]
        public int Duration { get; set; }
        
        [Required]
        [StringLength(20)]
        public string Level { get; set; } = string.Empty;
        
        public string ImageUrl { get; set; } = string.Empty;
        
        public bool IsActive { get; set; } = true;
        
        public int MaxStudents { get; set; } = 0;
        
        [StringLength(500)]
        public string Prerequisites { get; set; } = string.Empty;
        
        [StringLength(1000)]
        public string LearningOutcomes { get; set; } = string.Empty;
    }

    public class EnrollCourseRequest
    {
        [Required]
        public int CourseId { get; set; }
    }

    public class CourseSearchRequest
    {
        public string? SearchTerm { get; set; }
        public string? Category { get; set; }
        public string? Level { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public bool? IsActive { get; set; } = true;
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;
    }

    public class CourseStatsDto
    {
        public int TotalCourses { get; set; }
        public int ActiveCourses { get; set; }
        public int TotalEnrollments { get; set; }
        public int CompletedEnrollments { get; set; }
        public decimal AveragePrice { get; set; }
        public List<CategoryStatsDto> CategoryStats { get; set; } = new List<CategoryStatsDto>();
    }

    public class CategoryStatsDto
    {
        public string Category { get; set; } = string.Empty;
        public int CourseCount { get; set; }
        public int EnrollmentCount { get; set; }
    }
}
