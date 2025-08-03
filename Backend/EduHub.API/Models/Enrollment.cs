using System.ComponentModel.DataAnnotations;

namespace EduHub.API.Models
{
    public class Enrollment
    {
        public int Id { get; set; }
        
        [Required]
        public int UserId { get; set; }
        
        [Required]
        public int CourseId { get; set; }
        
        public DateTime EnrollmentDate { get; set; } = DateTime.Now;
        
        public EnrollmentStatus Status { get; set; } = EnrollmentStatus.Active;
        
        public int Progress { get; set; } = 0; // Percentage 0-100
        
        public DateTime? CompletionDate { get; set; }
        
        // Navigation properties
        public virtual User User { get; set; } = null!;
        public virtual Course Course { get; set; } = null!;
    }

    public enum EnrollmentStatus
    {
        Active = 0,
        Completed = 1,
        Dropped = 2,
        Suspended = 3
    }
}
