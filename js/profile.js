// Profile Management JavaScript for EduHub
const API_BASE_URL = 'http://localhost:5000/api';

// Initialize profile page
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    loadUserProfile();
    loadUserCourses();
    loadUserCertificates();
    initializeNavigation();
    initializeForms();
});

// Check if user is authenticated
function checkAuthentication() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const authToken = localStorage.getItem('authToken');
    
    if (!isLoggedIn || isLoggedIn !== 'true' || !authToken) {
        window.location.href = 'login.html';
        return;
    }
}

// Initialize navigation between sections
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.form-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all links and sections
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            
            // Add active class to clicked link
            this.classList.add('active');
            
            // Show corresponding section
            const sectionId = this.getAttribute('data-section');
            const section = document.getElementById(sectionId);
            if (section) {
                section.classList.add('active');
            }
        });
    });
}

// Initialize form handlers
function initializeForms() {
    // Personal info form
    const personalForm = document.getElementById('personalInfoForm');
    if (personalForm) {
        personalForm.addEventListener('submit', handlePersonalInfoSubmit);
    }
    
    // Password form
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordSubmit);
    }
    
    // Preferences form
    const preferencesForm = document.getElementById('preferencesForm');
    if (preferencesForm) {
        preferencesForm.addEventListener('submit', handlePreferencesSubmit);
    }
}

// Load user profile data
async function loadUserProfile() {
    try {
        const userName = localStorage.getItem('userName');
        const userEmail = localStorage.getItem('userEmail');
        
        // Update sidebar info
        document.getElementById('userName').textContent = userName || 'User';
        document.getElementById('userEmail').textContent = userEmail || 'user@example.com';
        
        // Update avatar with first letter of name
        const avatar = document.getElementById('userAvatar');
        if (userName) {
            avatar.textContent = userName.charAt(0).toUpperCase();
        }
        
        // Load additional profile data from API if available
        const authToken = localStorage.getItem('authToken');
        if (authToken) {
            try {
                const response = await fetch(`${API_BASE_URL}/users/profile`, {
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (response.ok) {
                    const profileData = await response.json();
                    populateProfileForm(profileData);
                }
            } catch (error) {
                console.log('Profile API not available, using localStorage data');
            }
        }
        
        // Populate form with available data
        document.getElementById('fullName').value = userName || '';
        document.getElementById('email').value = userEmail || '';
        
    } catch (error) {
        console.error('Error loading profile:', error);
        showAlert('Failed to load profile data', 'error');
    }
}

// Populate profile form with data
function populateProfileForm(data) {
    const fields = ['fullName', 'email', 'phone', 'dateOfBirth', 'bio', 'learningGoal', 'experienceLevel'];
    
    fields.forEach(field => {
        const element = document.getElementById(field);
        if (element && data[field]) {
            element.value = data[field];
        }
    });
    
    // Handle interests (multi-select)
    if (data.interests && Array.isArray(data.interests)) {
        const interestsSelect = document.getElementById('interests');
        Array.from(interestsSelect.options).forEach(option => {
            option.selected = data.interests.includes(option.value);
        });
    }
}

// Handle personal info form submission
async function handlePersonalInfoSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const profileData = {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        dateOfBirth: formData.get('dateOfBirth'),
        bio: formData.get('bio')
    };
    
    try {
        // Update localStorage
        localStorage.setItem('userName', profileData.fullName);
        localStorage.setItem('userEmail', profileData.email);
        
        // Update UI
        document.getElementById('userName').textContent = profileData.fullName;
        document.getElementById('userEmail').textContent = profileData.email;
        document.getElementById('userAvatar').textContent = profileData.fullName.charAt(0).toUpperCase();
        
        // Try to update via API
        const authToken = localStorage.getItem('authToken');
        if (authToken) {
            try {
                const response = await fetch(`${API_BASE_URL}/users/profile`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(profileData)
                });
                
                if (!response.ok) {
                    throw new Error('Failed to update profile on server');
                }
            } catch (apiError) {
                console.log('API update failed, but localStorage updated:', apiError);
            }
        }
        
        showAlert('Profile updated successfully!', 'success');
        
    } catch (error) {
        console.error('Error updating profile:', error);
        showAlert('Failed to update profile. Please try again.', 'error');
    }
}

// Handle password form submission
async function handlePasswordSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const currentPassword = formData.get('currentPassword');
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');
    
    // Validate passwords match
    if (newPassword !== confirmPassword) {
        showAlert('New passwords do not match!', 'error');
        return;
    }
    
    // Validate password strength
    if (newPassword.length < 6) {
        showAlert('Password must be at least 6 characters long!', 'error');
        return;
    }
    
    try {
        const authToken = localStorage.getItem('authToken');
        
        // Try to update via API
        if (authToken) {
            try {
                const response = await fetch(`${API_BASE_URL}/users/change-password`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        currentPassword,
                        newPassword
                    })
                });
                
                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.message || 'Failed to update password');
                }
            } catch (apiError) {
                console.log('API password update failed:', apiError);
                showAlert('Password update failed. Please try again.', 'error');
                return;
            }
        }
        
        // Clear form
        e.target.reset();
        showAlert('Password updated successfully!', 'success');
        
    } catch (error) {
        console.error('Error updating password:', error);
        showAlert('Failed to update password. Please try again.', 'error');
    }
}

// Handle preferences form submission
async function handlePreferencesSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const interests = Array.from(document.getElementById('interests').selectedOptions)
                          .map(option => option.value);
    
    const preferencesData = {
        learningGoal: formData.get('learningGoal'),
        experienceLevel: formData.get('experienceLevel'),
        interests: interests
    };
    
    try {
        // Store preferences in localStorage
        localStorage.setItem('userPreferences', JSON.stringify(preferencesData));
        
        // Try to update via API
        const authToken = localStorage.getItem('authToken');
        if (authToken) {
            try {
                const response = await fetch(`${API_BASE_URL}/users/preferences`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(preferencesData)
                });
                
                if (!response.ok) {
                    throw new Error('Failed to update preferences on server');
                }
            } catch (apiError) {
                console.log('API preferences update failed:', apiError);
            }
        }
        
        showAlert('Preferences saved successfully!', 'success');
        
    } catch (error) {
        console.error('Error saving preferences:', error);
        showAlert('Failed to save preferences. Please try again.', 'error');
    }
}

// Load user courses
async function loadUserCourses() {
    try {
        const authToken = localStorage.getItem('authToken');
        const userId = localStorage.getItem('userId');
        
        if (!authToken || !userId) {
            console.log('No auth token or user ID available');
            return;
        }
        
        // Try to fetch from API
        try {
            const response = await fetch(`${API_BASE_URL}/enrollments/user/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const enrollments = await response.json();
                displayUserCourses(enrollments);
                updateCourseStats(enrollments);
                return;
            }
        } catch (apiError) {
            console.log('API not available, showing sample data');
        }
        
        // Fallback to sample data
        const sampleCourses = [
            {
                id: 1,
                courseTitle: 'Web Development Fundamentals',
                progress: 75,
                status: 'Active',
                enrollmentDate: '2024-01-15'
            },
            {
                id: 2,
                courseTitle: 'JavaScript Advanced Concepts',
                progress: 45,
                status: 'Active',
                enrollmentDate: '2024-02-01'
            }
        ];
        
        displayUserCourses(sampleCourses);
        updateCourseStats(sampleCourses);
        
    } catch (error) {
        console.error('Error loading user courses:', error);
    }
}

// Display user courses
function displayUserCourses(courses) {
    const coursesList = document.getElementById('userCoursesList');
    
    if (!courses || courses.length === 0) {
        coursesList.innerHTML = '<p>No courses enrolled yet. <a href="courses.html">Browse courses</a> to get started!</p>';
        return;
    }
    
    coursesList.innerHTML = courses.map(course => `
        <div class="course-item">
            <div class="course-info">
                <h4>${course.courseTitle || course.title || 'Course Title'}</h4>
                <p>Enrolled: ${formatDate(course.enrollmentDate)} • Status: ${course.status || 'Active'}</p>
            </div>
            <div class="course-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${course.progress || 0}%"></div>
                </div>
                <span>${course.progress || 0}%</span>
            </div>
        </div>
    `).join('');
}

// Update course statistics
function updateCourseStats(courses) {
    const enrolledCount = courses.length;
    const completedCount = courses.filter(c => c.status === 'Completed' || (c.progress && c.progress >= 100)).length;
    const certificatesCount = courses.filter(c => c.certificateIssued || c.status === 'Completed').length;
    
    document.getElementById('enrolledCount').textContent = enrolledCount;
    document.getElementById('completedCount').textContent = completedCount;
    document.getElementById('certificatesCount').textContent = certificatesCount;
}

// Load user certificates
async function loadUserCertificates() {
    try {
        const authToken = localStorage.getItem('authToken');
        const userId = localStorage.getItem('userId');
        
        if (!authToken || !userId) {
            return;
        }
        
        // Try to fetch from API
        try {
            const response = await fetch(`${API_BASE_URL}/certificates/user/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const certificates = await response.json();
                displayCertificates(certificates);
                return;
            }
        } catch (apiError) {
            console.log('Certificates API not available');
        }
        
        // Fallback message
        const certificatesList = document.getElementById('certificatesList');
        certificatesList.innerHTML = '<p>Complete courses to earn certificates!</p>';
        
    } catch (error) {
        console.error('Error loading certificates:', error);
    }
}

// Display certificates
function displayCertificates(certificates) {
    const certificatesList = document.getElementById('certificatesList');
    
    if (!certificates || certificates.length === 0) {
        certificatesList.innerHTML = '<p>No certificates earned yet. Complete courses to earn certificates!</p>';
        return;
    }
    
    certificatesList.innerHTML = certificates.map(cert => `
        <div class="course-item">
            <div class="course-info">
                <h4>🏆 ${cert.courseTitle}</h4>
                <p>Issued: ${formatDate(cert.issueDate)} • Certificate ID: ${cert.certificateId}</p>
            </div>
            <div>
                <button class="btn btn-primary" onclick="downloadCertificate('${cert.id}')">Download</button>
            </div>
        </div>
    `).join('');
}

// Download certificate
function downloadCertificate(certificateId) {
    // This would typically generate and download a PDF certificate
    showAlert('Certificate download feature coming soon!', 'info');
}

// Show alert message
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${type}`;
    alertDiv.textContent = message;
    alertDiv.style.display = 'block';
    
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alertDiv);
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        alertDiv.style.display = 'none';
    }, 5000);
}

// Format date helper
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Logout function
function logout() {
    localStorage.clear();
    window.location.href = 'login.html';
}

// Make functions globally available
window.logout = logout;
window.downloadCertificate = downloadCertificate;
