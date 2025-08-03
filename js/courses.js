// Courses page functionality
const API_BASE_URL = 'http://localhost:5000/api';

// Global variables
let currentPage = 1;
let currentFilters = {};
let allCourses = [];
let myEnrollments = [];
let selectedCourseId = null;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    console.log('Courses page loaded');
    // AuthManager will handle navbar updates automatically
    loadCourses();
    loadMyEnrollments();
    setupEventListeners();
});

// Storage changes are now handled by AuthManager automatically

// Testing and debugging functions are now available globally through AuthManager
// Use window.checkAuthState() and window.refreshAuthState() instead

// Authentication functions are now handled by AuthManager
// These functions are kept for backward compatibility but delegate to AuthManager

function refreshAuthState() {
    console.log('🔄 Refreshing authentication state via AuthManager...');
    if (typeof AuthManager !== 'undefined') {
        AuthManager.updateNavbar();
        loadMyEnrollments();
    } else {
        console.warn('⚠️ AuthManager not available');
    }
}

function logout() {
    console.log('🚪 Logout called from courses.js');
    if (typeof AuthManager !== 'undefined') {
        AuthManager.logout();
    } else {
        // Fallback logout
        localStorage.clear();
        window.location.href = 'login.html';
    }
}

// Login/Register modal functions
function showLogin() {
    window.location.href = 'login.html';
}

function showRegister() {
    window.location.href = 'register.html';
}

// Event listeners
function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', performSearch);
    }
    
    // Filter buttons
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            // Apply filter
            applyFilters();
        });
    });
}

// API functions
async function makeAuthenticatedRequest(url, options = {}) {
    const token = localStorage.getItem('authToken');
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    // Debug authentication state
    console.log('\ud83d\udd11 Auth state for request:', {
        url,
        method: options.method || 'GET',
        hasToken: !!token,
        tokenLength: token ? token.length : 0,
        isLoggedIn,
        isEnrollment: url.includes('/enroll')
    });
    
    // Special handling for enrollment endpoints
    const isEnrollmentEndpoint = url.includes('/enroll');
    
    const defaultOptions = {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        }
    };
    
    const mergedOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    console.log('Making API request to:', url);
    
    // Don't log full headers with token for security
    const safeOptions = {...mergedOptions};
    if (safeOptions.headers && safeOptions.headers.Authorization) {
        safeOptions.headers = {...safeOptions.headers};
        safeOptions.headers.Authorization = 'Bearer [REDACTED]';
    }
    console.log('Request options:', safeOptions);
    
    try {
        // Check if backend is running before making request
        if (url.startsWith(API_BASE_URL) && !window._backendChecked) {
            try {
                const pingResponse = await fetch(`${API_BASE_URL}/health`, { 
                    method: 'GET',
                    mode: 'cors',
                    cache: 'no-cache',
                    headers: { 'Accept': 'application/json' }
                });
                window._backendChecked = true;
                console.log('Backend health check:', pingResponse.ok ? 'OK' : 'Failed');
                if (!pingResponse.ok) {
                    console.error('Backend server may not be running correctly');
                }
            } catch (pingError) {
                console.error('Backend server may not be running:', pingError);
                showError('Cannot connect to server. Please ensure the backend is running.');
                throw new Error('Backend server connection failed');
            }
        }
        
        const response = await fetch(url, mergedOptions);
        
        console.log(`Response status for ${url}:`, response.status);
        
        if (!response.ok) {
            if (response.status === 401) {
                console.warn('\u26d4 Unauthorized request (401):', url);
                
                // For enrollment endpoints, always show a clear error
                if (isEnrollmentEndpoint) {
                    console.error('Authentication required for enrollment');
                    showError('Please log in to enroll in this course');
                    // Don't return null so we can still process the response
                }
                // Only logout for sensitive operations, not for general browsing
                else if (url.includes('/courses') || url.includes('/auth') || url.includes('/public')) {
                    console.log('Public or semi-public endpoint, continuing without logout');
                    // Continue with response
                }
                else {
                    // For truly sensitive operations, just show an error instead of logging out
                    console.error('Authentication required for this operation');
                    showError('Please log in to perform this action');
                    return null;
                }
            }
            else if (response.status === 0) {
                console.error('\u26a0\ufe0f Network error - check if backend server is running');
                showError('Network error. Please check if the backend server is running.');
                throw new Error('Network error - check if backend server is running');
            }
            else if (response.status === 404 && isEnrollmentEndpoint) {
                console.error('\u26a0\ufe0f Enrollment endpoint not found (404)');
                showError('Enrollment feature is not available. The API endpoint may not be implemented.');
            }
            else if (response.status >= 500) {
                console.error(`\u26a0\ufe0f Server error (${response.status})`);
                showError('Server error occurred. Please try again later.');
            }
            
            // Don't throw for enrollment - let the calling function handle it
            if (!isEnrollmentEndpoint) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
        }
        
        return response;
    } catch (error) {
        console.error('\u274c API request failed:', error);
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            console.error('Network error - check CORS configuration and backend server');
            showError('Unable to connect to server. Please check your connection and ensure the backend is running.');
        }
        
        // For enrollment endpoints, we want to handle errors in the enrollment function
        if (!isEnrollmentEndpoint) {
            throw error;
        }
        return null;
    }
}

// Simple fetch for public endpoints (no auth required)
async function makePublicRequest(url, options = {}) {
    const defaultOptions = {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    const mergedOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    console.log('Making public API request to:', url);
    
    try {
        const response = await fetch(url, mergedOptions);
        
        console.log('Public response status:', response.status);
        
        if (!response.ok) {
            if (response.status === 0) {
                throw new Error('Network error - check if backend server is running');
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response;
    } catch (error) {
        console.error('Public API request failed:', error);
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            console.error('Network error - check CORS configuration and backend server');
            showError('Unable to connect to server. Please check your connection.');
        }
        throw error;
    }
}

// Load courses
async function loadCourses() {
    try {
        showLoading(true);
        console.log('Loading courses from API...');
        
        // Try public request first (no auth required for browsing courses)
        let response;
        try {
            response = await makePublicRequest(`${API_BASE_URL}/courses`);
        } catch (publicError) {
            console.log('Public request failed, trying authenticated request:', publicError);
            response = await makeAuthenticatedRequest(`${API_BASE_URL}/courses`);
        }
        
        if (!response) {
            console.error('No response received from courses API');
            showError('Unable to load courses. Please check your connection.');
            return;
        }
        
        const responseText = await response.text();
        console.log('Raw response:', responseText);
        
        let coursesData;
        try {
            coursesData = JSON.parse(responseText);
        } catch (parseError) {
            console.error('Failed to parse JSON response:', parseError);
            console.error('Response text:', responseText);
            showError('Invalid response from server. Please try again.');
            return;
        }
        
        allCourses = coursesData;
        console.log('Loaded courses:', allCourses);
        
        if (Array.isArray(allCourses) && allCourses.length > 0) {
            displayCourses(allCourses);
            console.log(`Successfully loaded ${allCourses.length} courses`);
        } else {
            console.log('No courses found or empty response');
            displayCourses([]);
            showError('No courses available at the moment.');
        }
    } catch (error) {
        console.error('Error loading courses:', error);
        showError('Failed to load courses. Please try again later.');
    } finally {
        showLoading(false);
    }
}

// Load user's enrollments
async function loadMyEnrollments() {
    // Check authentication state with detailed logging
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const authToken = localStorage.getItem('authToken');
    const userName = localStorage.getItem('userName');
    
    console.log('🔍 loadMyEnrollments auth check:', {
        isLoggedIn,
        hasToken: !!authToken,
        hasUserName: !!userName,
        userName
    });
    
    if (!isLoggedIn || !authToken) {
        console.log('⚠️ User not properly authenticated, skipping enrollment loading');
        // Don't try to load enrollments, but don't redirect or logout
        return;
    }
    
    try {
        console.log('Loading user enrollments from database...');
        // Use a try-catch for the API call to prevent errors from propagating
        try {
            const response = await makeAuthenticatedRequest(`${API_BASE_URL}/courses/my-enrollments`);
            if (!response) {
                console.log('⚠️ No response from enrollment API');
                return;
            }
            
            if (response.ok) {
                myEnrollments = await response.json();
                console.log(`✅ Loaded ${myEnrollments.length} enrollments from database:`, myEnrollments);
                displayMyEnrollments();
            } else {
                console.log(`⚠️ Failed to load enrollments: ${response.status} ${response.statusText}`);
                // Don't logout or redirect on enrollment loading failure
            }
        } catch (apiError) {
            console.error('API error in enrollment loading:', apiError);
            // Silently fail for enrollment loading issues
        }
    } catch (error) {
        console.error('Error in loadMyEnrollments:', error);
        // Don't propagate errors from enrollment loading
    }
}

// Display functions
function displayCourses(courses) {
    const coursesGrid = document.getElementById('coursesGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (!courses || courses.length === 0) {
        coursesGrid.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    coursesGrid.innerHTML = courses.map(course => createCourseCard(course)).join('');
}

function createCourseCard(course) {
    const isEnrolled = course.isEnrolled || myEnrollments.some(e => e.courseId === course.id && e.status === 'Active');
    const priceDisplay = course.price === 0 ? 'Free' : `$${course.price}`;
    const enrollmentText = course.maxStudents > 0 ? `${course.enrolledStudents}/${course.maxStudents}` : `${course.enrolledStudents}`;
    
    // Get course icon based on category
    const getCourseIcon = (category) => {
        switch(category?.toLowerCase()) {
            case 'web development': case 'web': return '🌐';
            case 'data science': case 'data': return '📊';
            case 'mobile development': case 'mobile': return '📱';
            case 'design': return '🎨';
            case 'business': return '💼';
            default: return '📚';
        }
    };
    
    return `
        <div class="course-card">
            <div class="course-image">
                ${getCourseIcon(course.category)}
            </div>
            <div class="course-content">
                <div class="course-title">${course.title || 'Untitled Course'}</div>
                <div class="course-instructor">
                    <i class="fas fa-user"></i> ${course.instructorName || 'TBA'}
                </div>
                <div class="course-description">
                    ${truncateText(course.description || 'No description available', 100)}
                </div>
                <div class="course-meta">
                    <span><i class="fas fa-tag"></i> ${course.category || 'General'}</span>
                    <span><i class="fas fa-signal"></i> ${course.level || 'Beginner'}</span>
                </div>
                <div class="course-meta">
                    <span><i class="fas fa-clock"></i> ${course.duration || 0}h</span>
                    <span><i class="fas fa-users"></i> ${enrollmentText} students</span>
                </div>
                <div class="course-price">${priceDisplay}</div>
                <div class="course-actions">
                    <button class="btn btn-info btn-sm" onclick="viewCourseDetails(${course.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                    ${isEnrolled ? 
                        `<button class="btn btn-success btn-sm" onclick="viewEnrollment(${course.id})">
                            <i class="fas fa-play"></i> Continue
                        </button>` :
                        `<button class="btn btn-success btn-sm" onclick="enrollInCourse(${course.id})">
                            <i class="fas fa-plus"></i> Enroll
                        </button>`
                    }
                </div>
            </div>
        </div>
    `;
}

function displayMyEnrollments() {
    const enrollmentsList = document.getElementById('myEnrollmentsList');
    
    if (!myEnrollments || myEnrollments.length === 0) {
        enrollmentsList.innerHTML = `
            <div class="col-12 text-center text-muted">
                <i class="fas fa-bookmark fa-2x mb-2"></i>
                <p>You haven't enrolled in any courses yet.</p>
            </div>
        `;
        return;
    }
    
    enrollmentsList.innerHTML = myEnrollments.map(enrollment => `
        <div class="col-md-6 col-lg-4 mb-3">
            <div class="card h-100">
                <div class="card-body">
                    <h6 class="card-title">${enrollment.courseTitle}</h6>
                    <div class="progress mb-2">
                        <div class="progress-bar" role="progressbar" style="width: ${enrollment.progress}%">
                            ${enrollment.progress}%
                        </div>
                    </div>
                    <small class="text-muted">
                        Status: <span class="badge bg-${getStatusColor(enrollment.status)}">${enrollment.status}</span>
                    </small>
                    <div class="mt-2">
                        <button class="btn btn-sm btn-primary" onclick="viewCourseDetails(${enrollment.courseId})">
                            View Course
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Course actions
async function enrollInCourse(courseId) {
    // Check authentication state with detailed logging
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const authToken = localStorage.getItem('authToken');
    const userName = localStorage.getItem('userName');
    
    console.log('\ud83d\udd0d Enrollment auth check:', {
        isLoggedIn,
        hasToken: !!authToken,
        hasUserName: !!userName,
        userName,
        courseId
    });
    
    if (!isLoggedIn || !authToken) {
        console.log('\u26a0\ufe0f User not properly authenticated for enrollment');
        alert('Please login to enroll in courses.');
        window.location.href = 'login.html';
        return;
    }
    
    // Show confirmation dialog
    const course = allCourses.find(c => c.id === courseId);
    const courseName = course ? course.title : 'this course';
    
    if (!confirm(`Are you sure you want to enroll in "${courseName}"?`)) {
        return;
    }
    
    try {
        console.log(`Attempting to enroll user ${userName} in course ${courseId}`);
        console.log('Using API endpoint:', `${API_BASE_URL}/courses/${courseId}/enroll`);
        
        // Log the auth token (first 10 chars only for security)
        const tokenPreview = authToken ? `${authToken.substring(0, 10)}...` : 'null';
        console.log(`Using auth token: ${tokenPreview}`);
        
        // Make the enrollment request with detailed error handling
        try {
            const response = await makeAuthenticatedRequest(`${API_BASE_URL}/courses/${courseId}/enroll`, {
                method: 'POST'
            });
            
            if (!response) {
                console.error('\u26a0\ufe0f No response received from enrollment API');
                showError('No response from server. Please check your connection and try again.');
                return;
            }
            
            console.log('Enrollment response status:', response.status);
            
            if (response.ok) {
                const enrollment = await response.json();
                console.log('\u2705 Enrollment successful! Database updated:', enrollment);
                console.log('Enrollment details:', {
                    enrollmentId: enrollment.id,
                    userId: enrollment.userId,
                    courseId: enrollment.courseId,
                    courseName: enrollment.courseTitle,
                    enrollmentDate: enrollment.enrollmentDate,
                    status: enrollment.status
                });
                
                // Show success message with enrollment details
                showSuccess(`Successfully enrolled in "${enrollment.courseTitle}"! Your enrollment ID is ${enrollment.id}.`);
                
                // Refresh data to show updated enrollment status
                console.log('Refreshing course data to reflect enrollment...');
                await loadCourses();
                await loadMyEnrollments();
                
                console.log('\u2705 Course data refreshed successfully');
            } else {
                // Get the error response and log it
                let errorText = '';
                try {
                    errorText = await response.text();
                    console.error('\u274c Enrollment failed:', response.status, errorText);
                } catch (textError) {
                    console.error('\u274c Could not read error response text:', textError);
                }
                
                // Parse error message if it's JSON
                let errorMessage = errorText || 'Unknown error';
                try {
                    if (errorText && errorText.trim().startsWith('{')) {
                        const errorJson = JSON.parse(errorText);
                        errorMessage = errorJson.message || errorJson.title || errorText;
                    }
                } catch (jsonError) {
                    console.error('Error parsing error response as JSON:', jsonError);
                    // Use raw text if not JSON
                }
                
                showError(`Failed to enroll: ${errorMessage}`);
            }
        } catch (requestError) {
            console.error('\u274c Error making enrollment request:', requestError);
            showError(`Request error: ${requestError.message}`);
        }
    } catch (error) {
        console.error('\u274c Error during enrollment process:', error);
        showError(`Enrollment error: ${error.message}`);
    }
}

async function viewCourseDetails(courseId) {
    try {
        const response = await makeAuthenticatedRequest(`${API_BASE_URL}/courses/${courseId}`);
        if (!response) return;
        
        const course = await response.json();
        selectedCourseId = courseId;
        
        const modal = new bootstrap.Modal(document.getElementById('courseDetailModal'));
        document.getElementById('courseDetailTitle').textContent = course.title;
        
        const isEnrolled = course.isEnrolled || myEnrollments.some(e => e.courseId === course.id && e.status === 'Active');
        const enrollBtn = document.getElementById('enrollModalBtn');
        
        if (isEnrolled) {
            enrollBtn.textContent = 'Already Enrolled';
            enrollBtn.disabled = true;
            enrollBtn.className = 'btn btn-secondary';
        } else {
            enrollBtn.textContent = 'Enroll Now';
            enrollBtn.disabled = false;
            enrollBtn.className = 'btn btn-primary';
        }
        
        document.getElementById('courseDetailBody').innerHTML = `
            <div class="row">
                <div class="col-md-8">
                    <h5>Description</h5>
                    <p>${course.description}</p>
                    
                    ${course.prerequisites ? `
                        <h6>Prerequisites</h6>
                        <p>${course.prerequisites}</p>
                    ` : ''}
                    
                    ${course.learningOutcomes ? `
                        <h6>Learning Outcomes</h6>
                        <p>${course.learningOutcomes}</p>
                    ` : ''}
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body">
                            <h6>Course Information</h6>
                            <p><strong>Instructor:</strong> ${course.instructorName}</p>
                            <p><strong>Category:</strong> ${course.category}</p>
                            <p><strong>Level:</strong> ${course.level}</p>
                            <p><strong>Duration:</strong> ${course.duration} hours</p>
                            <p><strong>Price:</strong> ${course.price === 0 ? 'Free' : '$' + course.price}</p>
                            <p><strong>Students:</strong> ${course.enrolledStudents}${course.maxStudents > 0 ? '/' + course.maxStudents : ''}</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        modal.show();
    } catch (error) {
        console.error('Error loading course details:', error);
        showError('Failed to load course details');
    }
}

function enrollFromModal() {
    if (selectedCourseId) {
        enrollInCourse(selectedCourseId);
        bootstrap.Modal.getInstance(document.getElementById('courseDetailModal')).hide();
    }
}

function viewEnrollment(courseId) {
    // Navigate to course content or learning page
    window.location.href = `course-content.html?id=${courseId}`;
}

// Search and filter functions
function performSearch() {
    const searchTerm = document.getElementById('heroSearch').value;
    document.getElementById('searchInput').value = searchTerm;
    applyFilters();
}

function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const activeFilterBtn = document.querySelector('.filter-btn.active');
    const categoryFilter = activeFilterBtn ? activeFilterBtn.dataset.category : '';
    
    let filteredCourses = allCourses.filter(course => {
        const matchesSearch = course.title.toLowerCase().includes(searchTerm) || 
                            course.description.toLowerCase().includes(searchTerm) ||
                            course.instructorName.toLowerCase().includes(searchTerm);
        
        const matchesCategory = !categoryFilter || 
                              course.category.toLowerCase().includes(categoryFilter.toLowerCase()) ||
                              (categoryFilter === 'web' && course.category.toLowerCase().includes('web development')) ||
                              (categoryFilter === 'data' && course.category.toLowerCase().includes('data science')) ||
                              (categoryFilter === 'mobile' && course.category.toLowerCase().includes('mobile development'));
        
        return matchesSearch && matchesCategory;
    });
    
    displayCourses(filteredCourses);
    console.log(`Filtered ${filteredCourses.length} courses from ${allCourses.length} total`);
}

// Utility functions
function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substr(0, maxLength) + '...';
}

function getStatusColor(status) {
    switch (status.toLowerCase()) {
        case 'active': return 'success';
        case 'completed': return 'primary';
        case 'dropped': return 'danger';
        case 'suspended': return 'warning';
        default: return 'secondary';
    }
}

function showLoading(show) {
    const loadingState = document.getElementById('loadingState');
    const coursesGrid = document.getElementById('coursesGrid');
    
    if (show) {
        loadingState.style.display = 'block';
        coursesGrid.style.display = 'none';
    } else {
        loadingState.style.display = 'none';
        coursesGrid.style.display = 'grid';
    }
}

function showError(message) {
    // Create and show error alert
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-danger alert-dismissible fade show position-fixed';
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; max-width: 400px;';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(alertDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.parentNode.removeChild(alertDiv);
        }
    }, 5000);
}

function showSuccess(message) {
    // Create and show success alert
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-success alert-dismissible fade show position-fixed';
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; max-width: 400px;';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(alertDiv);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.parentNode.removeChild(alertDiv);
        }
    }, 3000);
}

// Debug function to check authentication state
function debugAuthState() {
    console.log('🔍 DEBUG AUTH STATE:');
    console.log('localStorage contents:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        console.log(`  ${key}: ${value}`);
    }
    
    console.log('AuthManager.isAuthenticated():', typeof AuthManager !== 'undefined' ? AuthManager.isAuthenticated() : 'AuthManager not defined');
    console.log('DOM elements:');
    console.log('  authButtons:', document.getElementById('authButtons') ? 'found' : 'not found');
    console.log('  userMenu:', document.getElementById('userMenu') ? 'found' : 'not found');
    console.log('  welcomeMessage:', document.getElementById('welcomeMessage') ? 'found' : 'not found');
    
    // Force navbar update
    if (typeof AuthManager !== 'undefined') {
        console.log('Forcing navbar update...');
        AuthManager.updateNavbar();
    }
}

// Global functions for onclick handlers
window.enrollInCourse = enrollInCourse;
window.viewCourseDetails = viewCourseDetails;
window.enrollFromModal = enrollFromModal;
window.viewEnrollment = viewEnrollment;
window.performSearch = performSearch;
window.applyFilters = applyFilters;
window.debugAuthState = debugAuthState;
window.logout = logout;
