using System.ComponentModel.DataAnnotations;

namespace EduHub.API.Models
{
    public class Lesson
    {
        public int Id { get; set; }
        
        [Required]
        public int CourseId { get; set; }
        
        [Required]
        [StringLength(200)]
        public string Title { get; set; } = string.Empty;
        
        [StringLength(1000)]
        public string Description { get; set; } = string.Empty;
        
        [Required]
        [Range(1, 600)] // 1 to 600 minutes
        public int Duration { get; set; }
        
        [Required]
        [StringLength(50)]
        public string Type { get; set; } = "video"; // video, text, quiz, assignment
        
        public int OrderIndex { get; set; }
        
        public string ContentUrl { get; set; } = string.Empty;
        
        public bool IsActive { get; set; } = true;
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        
        public DateTime? UpdatedDate { get; set; }
        
        // Navigation properties
        public virtual Course Course { get; set; } = null!;
    }
}
