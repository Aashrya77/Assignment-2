using Microsoft.EntityFrameworkCore;
using EduHub.API.Models;

namespace EduHub.API.Data
{
    public class EduHubDbContext : DbContext
    {
        public EduHubDbContext(DbContextOptions<EduHubDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Course> Courses { get; set; }
        public DbSet<Enrollment> Enrollments { get; set; }
        public DbSet<Lesson> Lessons { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // User configuration
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.Email).IsUnique();
                entity.Property(e => e.Email).IsRequired().HasMaxLength(255);
                entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
                entity.Property(e => e.Password).IsRequired();
            });

            // Course configuration
            modelBuilder.Entity<Course>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Title).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Description).IsRequired();
                entity.Property(e => e.Category).IsRequired().HasMaxLength(50);
                entity.Property(e => e.Price).HasColumnType("decimal(18,2)");
            });

            // Enrollment configuration
            modelBuilder.Entity<Enrollment>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasOne(e => e.User)
                      .WithMany(u => u.Enrollments)
                      .HasForeignKey(e => e.UserId)
                      .OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(e => e.Course)
                      .WithMany(c => c.Enrollments)
                      .HasForeignKey(e => e.CourseId)
                      .OnDelete(DeleteBehavior.Cascade);
            });





            // Seed initial data
            SeedData(modelBuilder);
        }

        private void SeedData(ModelBuilder modelBuilder)
        {
            // Seed admin user first to ensure it exists for foreign key relationships
            modelBuilder.Entity<User>().HasData(
                new User
                {
                    Id = 1,
                    Name = "Admin User",
                    Email = "admin@eduhub.com",
                    Password = BCrypt.Net.BCrypt.HashPassword("admin123"),
                    UserType = UserType.Admin,
                    RegistrationDate = DateTime.Now,
                    IsActive = true
                }
            );
            
            // Seed courses
            modelBuilder.Entity<Course>().HasData(
                new Course
                {
                    Id = 1,
                    Title = "Complete Web Development Bootcamp",
                    Description = "Learn HTML, CSS, JavaScript, React, Node.js and more. This comprehensive course covers everything you need to become a full-stack web developer.",
                    Category = "Programming",
                    Price = 99.99m,
                    Duration = 120, // 120 hours
                    Level = "Beginner",
                    InstructorId = 1, // Admin user
                    ImageUrl = "https://example.com/web-dev.jpg",
                    Prerequisites = "Basic computer skills",
                    LearningOutcomes = "Build responsive websites, Create web applications, Understand modern frameworks",
                    MaxStudents = 100,
                    IsActive = true,
                    CreatedDate = DateTime.Now
                },
                new Course
                {
                    Id = 2,
                    Title = "Data Science with Python",
                    Description = "Master data analysis and machine learning with Python. Learn pandas, numpy, scikit-learn and more.",
                    Category = "Data Science",
                    Price = 149.99m,
                    Duration = 180, // 180 hours
                    Level = "Intermediate",
                    InstructorId = 1, // Admin user
                    ImageUrl = "https://example.com/data-science.jpg",
                    Prerequisites = "Basic Python knowledge",
                    LearningOutcomes = "Analyze data, Build ML models, Create visualizations",
                    MaxStudents = 50,
                    IsActive = true,
                    CreatedDate = DateTime.Now
                },
                new Course
                {
                    Id = 3,
                    Title = "Mobile App Development",
                    Description = "Build iOS and Android apps with React Native. Learn to create cross-platform mobile applications.",
                    Category = "Programming",
                    Price = 129.99m,
                    Duration = 150, // 150 hours
                    Level = "Intermediate",
                    InstructorId = 1, // Admin user
                    ImageUrl = "https://example.com/mobile-dev.jpg",
                    Prerequisites = "JavaScript knowledge",
                    LearningOutcomes = "Build mobile apps, Publish to app stores, Handle device features",
                    MaxStudents = 75,
                    IsActive = true,
                    CreatedDate = DateTime.Now
                }
            );
            

        }
    }
}
