using System.ComponentModel.DataAnnotations;

namespace EduHub.API.Models
{
    public class Course
    {
        public int Id { get; set; }
        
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
        [Range(1, 1000)] // 1 to 1000 hours
        public int Duration { get; set; } // Duration in hours
        
        [Required]
        [StringLength(20)]
        public string Level { get; set; } = "Beginner"; // Beginner, Intermediate, Advanced
        
        public string ImageUrl { get; set; } = string.Empty;
        
        public bool IsActive { get; set; } = true;
        
        [Required]
        public int InstructorId { get; set; } // User who created the course
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        
        public DateTime? UpdatedDate { get; set; }
        
        public int MaxStudents { get; set; } = 0; // 0 means unlimited
        
        [StringLength(500)]
        public string Prerequisites { get; set; } = string.Empty;
        
        [StringLength(1000)]
        public string LearningOutcomes { get; set; } = string.Empty;
        
        // Navigation properties
        public virtual User Instructor { get; set; } = null!;
        public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
        public virtual ICollection<Lesson> Lessons { get; set; } = new List<Lesson>();
    }
}
