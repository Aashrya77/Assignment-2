// Admin JavaScript for EduHub - Updated for user management
const API_BASE_URL = 'http://localhost:5000/api';

// Debug: Ensure we're using the correct API base URL
console.log('API_BASE_URL:', API_BASE_URL);

// Course Management Functions
let allCourses = [];
let filteredCourses = [];

// Load courses from backend API
async function loadCourses() {
    try {
        console.log('Loading courses from API...');
        const token = localStorage.getItem('authToken');
        
        const response = await fetch(`${API_BASE_URL}/courses`, {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            }
        });
        
        console.log('Courses response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        allCourses = await response.json();
        filteredCourses = [...allCourses];
        console.log('Loaded courses:', allCourses);
        
        displayCourses(filteredCourses);
        updateCourseStats();
    } catch (error) {
        console.error('Error loading courses:', error);
        showMessage('Failed to load courses. Please try again.', 'error');
    }
}

// Display courses in the admin table
function displayCourses(courses) {
    const tbody = document.getElementById('coursesTableBody');
    if (!tbody) {
        console.error('Courses table body not found');
        return;
    }

    if (!courses || courses.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; color: #666; padding: 2rem;">
                    No courses found
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = courses.map(course => `
        <tr>
            <td>${course.id}</td>
            <td>${course.title}</td>
            <td>${course.category}</td>
            <td>${course.level}</td>
            <td>$${course.price === 0 ? 'Free' : course.price.toFixed(2)}</td>
            <td>${course.duration}h</td>
            <td>${course.instructorName}</td>
            <td>${course.enrolledStudents}${course.maxStudents > 0 ? '/' + course.maxStudents : ''}</td>
            <td><span class="status-badge ${course.isActive ? 'status-active' : 'status-inactive'}">${course.isActive ? 'Active' : 'Inactive'}</span></td>
            <td>
                <button class="btn btn-secondary" onclick="editCourse(${course.id})">Edit</button>
                <button class="btn btn-danger" onclick="deleteCourse(${course.id})">Delete</button>
                <button class="btn btn-info" onclick="viewCourseDetails(${course.id})">Details</button>
            </td>
        </tr>
    `).join('');
}

// Open add course modal
function openAddCourseModal() {
    document.getElementById('courseModalTitle').textContent = 'Add New Course';
    document.getElementById('courseId').value = '';
    
    // Clear all form fields
    document.getElementById('courseTitle').value = '';
    document.getElementById('courseCategory').value = '';
    document.getElementById('courseDescription').value = '';
    document.getElementById('coursePrice').value = '';
    document.getElementById('courseDuration').value = '';
    document.getElementById('courseLevel').value = '';
    document.getElementById('courseMaxStudents').value = '0';
    document.getElementById('courseImageUrl').value = '';
    document.getElementById('coursePrerequisites').value = '';
    document.getElementById('courseLearningOutcomes').value = '';
    
    // Clear any previous errors
    clearCourseFormErrors();
    
    document.getElementById('addCourseModal').style.display = 'block';
}

// Save course (create or update)
async function saveCourse(event) {
    event.preventDefault();
    
    const courseId = document.getElementById('courseId').value;
    const isEdit = courseId !== '';
    
    const courseData = {
        title: document.getElementById('courseTitle').value.trim(),
        category: document.getElementById('courseCategory').value,
        description: document.getElementById('courseDescription').value.trim(),
        price: parseFloat(document.getElementById('coursePrice').value) || 0,
        duration: parseInt(document.getElementById('courseDuration').value) || 1,
        level: document.getElementById('courseLevel').value,
        maxStudents: parseInt(document.getElementById('courseMaxStudents').value) || 0,
        imageUrl: document.getElementById('courseImageUrl').value.trim(),
        prerequisites: document.getElementById('coursePrerequisites').value.trim(),
        learningOutcomes: document.getElementById('courseLearningOutcomes').value.trim(),
        isActive: true
    };
    
    // Validate form data
    const validationErrors = validateCourseForm(courseData);
    if (validationErrors.length > 0) {
        displayCourseFormErrors(validationErrors);
        return;
    }
    
    try {
        const token = localStorage.getItem('authToken');
        const url = isEdit ? `${API_BASE_URL}/courses/${courseId}` : `${API_BASE_URL}/courses`;
        const method = isEdit ? 'PUT' : 'POST';
        
        console.log(`${isEdit ? 'Updating' : 'Creating'} course:`, courseData);
        console.log('Using auth token:', token ? 'Token exists' : 'No token');
        
        if (!token) {
            showMessage('You must be logged in to perform this action', 'error');
            return;
        }
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(courseData)
        });
        
        console.log('Save course response status:', response.status);
        
        if (response.ok) {
            showMessage(`Course ${isEdit ? 'updated' : 'created'} successfully!`, 'success');
            document.getElementById('addCourseModal').style.display = 'none';
            await loadCourses(); // Reload courses
        } else {
            const errorData = await response.text();
            console.error('Save course error:', errorData);
            showMessage(errorData || `Failed to ${isEdit ? 'update' : 'create'} course`, 'error');
        }
    } catch (error) {
        console.error('Error saving course:', error);
        showMessage(`Failed to ${isEdit ? 'update' : 'create'} course. Please try again.`, 'error');
    }
}

// Edit course - populate modal with course data
async function editCourse(courseId) {
    try {
        const token = localStorage.getItem('authToken');
        
        const response = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const course = await response.json();
        
        // Populate modal with course data
        document.getElementById('courseModalTitle').textContent = 'Edit Course';
        document.getElementById('courseId').value = course.id;
        document.getElementById('courseTitle').value = course.title;
        document.getElementById('courseCategory').value = course.category;
        document.getElementById('courseDescription').value = course.description;
        document.getElementById('coursePrice').value = course.price;
        document.getElementById('courseDuration').value = course.duration;
        document.getElementById('courseLevel').value = course.level;
        document.getElementById('courseMaxStudents').value = course.maxStudents;
        document.getElementById('courseImageUrl').value = course.imageUrl || '';
        document.getElementById('coursePrerequisites').value = course.prerequisites || '';
        document.getElementById('courseLearningOutcomes').value = course.learningOutcomes || '';
        
        // Clear any previous errors
        clearCourseFormErrors();
        
        document.getElementById('addCourseModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading course for edit:', error);
        showMessage('Failed to load course details for editing.', 'error');
    }
}

// Delete course
async function deleteCourse(courseId) {
    if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
        return;
    }
    
    try {
        const token = localStorage.getItem('authToken');
        
        console.log('Deleting course with ID:', courseId);
        
        const response = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            }
        });
        
        console.log('Delete course response status:', response.status);
        
        if (response.ok || response.status === 204) {
            showMessage('Course deleted successfully!', 'success');
            await loadCourses(); // Reload courses
        } else {
            const errorData = await response.text();
            console.error('Delete course error:', errorData);
            showMessage(errorData || 'Failed to delete course', 'error');
        }
    } catch (error) {
        console.error('Error deleting course:', error);
        showMessage('Failed to delete course. Please try again.', 'error');
    }
}

// View course details
function viewCourseDetails(courseId) {
    const course = allCourses.find(c => c.id === courseId);
    if (!course) {
        showMessage('Course not found', 'error');
        return;
    }
    
    alert(`Course Details:\n\nTitle: ${course.title}\nCategory: ${course.category}\nLevel: ${course.level}\nPrice: $${course.price}\nDuration: ${course.duration} hours\nInstructor: ${course.instructorName}\nEnrolled Students: ${course.enrolledStudents}\nStatus: ${course.isActive ? 'Active' : 'Inactive'}\n\nDescription: ${course.description}`);
}

// Filter courses
function filterCourses() {
    const searchTerm = document.getElementById('courseSearch')?.value.toLowerCase() || '';
    const category = document.getElementById('courseCategoryFilter')?.value || '';
    const level = document.getElementById('courseLevelFilter')?.value || '';
    const status = document.getElementById('courseStatusFilter')?.value || '';
    
    filteredCourses = allCourses.filter(course => {
        const matchesSearch = !searchTerm || 
            course.title.toLowerCase().includes(searchTerm) ||
            course.instructorName.toLowerCase().includes(searchTerm) ||
            course.description.toLowerCase().includes(searchTerm);
            
        const matchesCategory = !category || course.category === category;
        const matchesLevel = !level || course.level === level;
        const matchesStatus = !status || course.isActive.toString() === status;
        
        return matchesSearch && matchesCategory && matchesLevel && matchesStatus;
    });
    
    displayCourses(filteredCourses);
}

// Load course statistics
function loadCourseStats() {
    loadCourses(); // This will also update stats
}

// Update course statistics
function updateCourseStats() {
    const totalCourses = allCourses.length;
    const activeCourses = allCourses.filter(c => c.isActive).length;
    
    // Update dashboard stats
    const totalCoursesElement = document.getElementById('totalCourses');
    if (totalCoursesElement) {
        totalCoursesElement.textContent = activeCourses;
    }
}

// Validate course form
function validateCourseForm(courseData) {
    const errors = [];
    
    if (!courseData.title || courseData.title.length < 3) {
        errors.push({ field: 'courseTitle', message: 'Title must be at least 3 characters long' });
    }
    
    if (!courseData.category) {
        errors.push({ field: 'courseCategory', message: 'Please select a category' });
    }
    
    if (!courseData.description || courseData.description.length < 10) {
        errors.push({ field: 'courseDescription', message: 'Description must be at least 10 characters long' });
    }
    
    if (courseData.price < 0 || courseData.price > 999999.99) {
        errors.push({ field: 'coursePrice', message: 'Price must be between 0 and 999999.99' });
    }
    
    if (courseData.duration < 1 || courseData.duration > 1000) {
        errors.push({ field: 'courseDuration', message: 'Duration must be between 1 and 1000 hours' });
    }
    
    if (!courseData.level) {
        errors.push({ field: 'courseLevel', message: 'Please select a level' });
    }
    
    return errors;
}

// Display course form errors
function displayCourseFormErrors(errors) {
    // Clear previous errors
    clearCourseFormErrors();
    
    errors.forEach(error => {
        const errorElement = document.getElementById(error.field + 'Error');
        if (errorElement) {
            errorElement.textContent = error.message;
            errorElement.style.display = 'block';
        }
    });
}

// Clear course form errors
function clearCourseFormErrors() {
    const errorElements = document.querySelectorAll('#addCourseModal .error');
    errorElements.forEach(element => {
        element.textContent = '';
        element.style.display = 'none';
    });
}

async function addCourse(courseData) {
    try {
        // Ensure all required fields are present
        const course = {
            title: courseData.title,
            description: courseData.description || 'No description provided',
            category: courseData.category || 'web',
            price: courseData.price || 0,
            duration: courseData.duration ? `${courseData.duration} weeks` : '4 weeks',
            level: courseData.level || 'beginner',
            isActive: true,
            rating: 0,
            studentCount: 0,
            icon: '📚',
            gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        };

        const response = await fetch(`${API_BASE_URL}/courses`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(course)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.title || 'Failed to add course');
        }

        const newCourse = await response.json();
        showMessage('Course added successfully!', 'success');
        loadCourses();
        return newCourse;
    } catch (error) {
        console.error('Error adding course:', error);
        showMessage(error.message || 'Failed to add course', 'error');
        throw error;
    }
}

async function updateCourse(id, courseData) {
    try {
        // Include the ID in the course data
        const dataToUpdate = {
            ...courseData,
            id: parseInt(id)
        };

        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(dataToUpdate)
        });

        if (!response.ok) {
            let errorMessage = 'Failed to update course';
            try {
                const errorData = await response.json();
                errorMessage = errorData.title || errorData.message || errorMessage;
            } catch (e) {
                console.error('Error parsing error response:', e);
            }
            throw new Error(errorMessage);
        }

        // The endpoint returns NoContent (204) on success, so we don't parse JSON
        return true;
    } catch (error) {
        console.error('Error updating course:', error);
        showMessage(error.message || 'Failed to update course. Please try again.', 'error');
        throw error;
    }
}

async function deleteCourse(id) {
    console.log('deleteCourse function called with id:', id);
    
    const confirmMessage = `Are you sure you want to delete course with ID ${id}?\n\nThis action cannot be undone.`;
    if (!confirm(confirmMessage)) {
        console.log('User cancelled course delete operation');
        return;
    }

    try {
        const token = localStorage.getItem('authToken');
        
        console.log('Attempting to delete course:', {
            courseId: id,
            courseIdType: typeof id,
            token: token ? 'Present' : 'Missing',
            apiUrl: `${API_BASE_URL}/courses/${id}`
        });
        
        if (!token) {
            throw new Error('Authentication token missing. Please login as admin.');
        }
        
        // Show loading state
        showMessage('Deleting course...', 'info');
        
        const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Delete course response:', {
            status: response.status,
            statusText: response.statusText,
            ok: response.ok,
            headers: Object.fromEntries(response.headers.entries())
        });

        if (!response.ok) {
            let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.message || errorData.title || errorMessage;
                console.error('Delete course error response:', errorData);
            } catch (e) {
                console.error('Could not parse delete course error response:', e);
                // For 204 No Content responses, this is expected
                if (response.status === 204) {
                    console.log('Course delete successful (204 No Content)');
                    showMessage('Course deleted successfully!', 'success');
                    await loadCourses();
                    return;
                }
            }
            throw new Error(errorMessage);
        }

        // Handle successful delete (200 or 204)
        if (response.status === 204 || response.status === 200) {
            console.log('Course delete successful');
            showMessage('Course deleted successfully!', 'success');
            await loadCourses();
        } else {
            console.warn('Unexpected success status for course delete:', response.status);
            showMessage('Course deleted successfully!', 'success');
            await loadCourses();
        }
    } catch (error) {
        console.error('Error deleting course:', error);
        showMessage(error.message || 'Failed to delete course', 'error');
    }
}

// Initialize the admin page
// Enhanced user form management with validation
function validateUserForm(formData) {
    const errors = {};
    
    // Validate name
    if (!formData.name || formData.name.trim().length < 2) {
        errors.name = 'Name must be at least 2 characters long';
    }
    
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email || !emailRegex.test(formData.email)) {
        errors.email = 'Please enter a valid email address';
    }
    
    // Validate password (only for new users)
    if (!formData.userId && (!formData.password || formData.password.length < 6)) {
        errors.password = 'Password must be at least 6 characters long';
    }
    
    // Validate user type
    if (!formData.userType) {
        errors.userType = 'Please select a user type';
    }
    
    return errors;
}

function displayFormErrors(errors, formPrefix = 'newUser') {
    // Clear previous errors
    document.querySelectorAll('.error').forEach(el => el.textContent = '');
    
    // Display new errors
    Object.keys(errors).forEach(field => {
        const errorElement = document.getElementById(`${formPrefix}${field.charAt(0).toUpperCase() + field.slice(1)}Error`);
        if (errorElement) {
            errorElement.textContent = errors[field];
        }
    });
}

// Handle user form submission
function addUser(event) {
    event.preventDefault();
    
    const name = document.getElementById('newUserName').value;
    const email = document.getElementById('newUserEmail').value;
    const password = document.getElementById('newUserPassword').value;
    const userType = document.getElementById('newUserType').value;
    const userId = document.getElementById('userId').value;
    
    const userData = {
        name: name,
        email: email,
        password: password,
        userType: userType,
        userId: userId,
        isActive: true
    };
    
    // Validate form data
    const errors = validateUserForm(userData);
    if (Object.keys(errors).length > 0) {
        displayFormErrors(errors);
        return;
    }
    
    // Format user type
    userData.userType = userType.charAt(0).toUpperCase() + userType.slice(1);
    
    if (userId) {
        // Update existing user
        saveUser(userData, parseInt(userId));
    } else {
        // Create new user
        saveUser(userData);
    }
    
    // Reset form and close modal on success
    event.target.reset();
    document.getElementById('addUserModal').style.display = 'none';
    document.getElementById('userId').value = '';
    document.getElementById('addUserModal').style.display = 'none';
}

// Helper function to open add user modal
function openAddUserModal() {
    // Reset form
    document.getElementById('userId').value = '';
    document.getElementById('newUserName').value = '';
    document.getElementById('newUserEmail').value = '';
    document.getElementById('newUserPassword').value = '';
    document.getElementById('newUserType').value = 'student';
    
    // Reset modal title and password field
    document.getElementById('userModalTitle').textContent = 'Add New User';
    const passwordField = document.getElementById('newUserPassword');
    if (passwordField) {
        passwordField.required = true;
        passwordField.placeholder = 'Enter password';
    }
    
    // Show modal
    document.getElementById('addUserModal').style.display = 'block';
}

// Enhanced filter function with backend integration
function filterUsers(searchTerm = '') {
    const userTypeFilter = document.getElementById('userTypeFilter')?.value || '';
    const statusFilter = document.getElementById('statusFilter')?.value || '';
    
    // Convert status filter to boolean if needed
    let isActiveFilter = null;
    if (statusFilter === 'true') isActiveFilter = true;
    if (statusFilter === 'false') isActiveFilter = false;
    
    // Use backend search if available
    if (searchTerm || userTypeFilter || isActiveFilter !== null) {
        searchUsers(searchTerm, userTypeFilter, isActiveFilter);
        return;
    }
    
    // If no filters, reload all users
    loadUsers();
}

// Authentication setup for admin panel
async function setupTestAuth() {
    console.log('Setting up authentication for admin panel...');
    
    // Check if we already have a valid token
    if (!localStorage.getItem('authToken') || !localStorage.getItem('isLoggedIn')) {
        try {
            // Perform actual login with admin credentials
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: 'admin@eduhub.com',
                    password: 'admin123'
                })
            });
            
            console.log('Login response status:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                console.log('Login successful, storing token and user data');
                
                // Store the real JWT token and user info
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('userName', data.name);
                localStorage.setItem('userEmail', data.email);
                localStorage.setItem('userType', data.userType);
                localStorage.setItem('isLoggedIn', 'true');
                
                console.log('Authentication setup complete with real JWT token');
            } else {
                console.error('Login failed:', await response.text());
                // Redirect to login page if authentication fails
                window.location.href = 'login.html';
            }
        } catch (error) {
            console.error('Authentication setup error:', error);
        }
    } else {
        console.log('Using existing authentication token');
    }
}

// Initialize the admin page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Setup test authentication
    setupTestAuth();
    
    // Load initial data
    loadUsers();
    loadCourses();
    loadEnrollments();
    loadUserStats();
    
    // Setup event listeners for user management
    const userSearchInput = document.getElementById('userSearch');
    if (userSearchInput) {
        userSearchInput.addEventListener('input', (e) => {
            filterUsers(e.target.value);
        });
    }
    
    const userTypeFilter = document.getElementById('userTypeFilter');
    if (userTypeFilter) {
        userTypeFilter.addEventListener('change', () => {
            filterUsers();
        });
    }
    
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', () => {
            filterUsers();
        });
    }
    
    // Setup event listeners for course management
    const courseSearchInput = document.getElementById('courseSearch');
    if (courseSearchInput) {
        courseSearchInput.addEventListener('input', (e) => {
            filterCourses();
        });
    }
    
    const courseCategoryFilter = document.getElementById('courseCategoryFilter');
    if (courseCategoryFilter) {
        courseCategoryFilter.addEventListener('change', () => {
            filterCourses();
        });
    }
    
    const courseLevelFilter = document.getElementById('courseLevelFilter');
    if (courseLevelFilter) {
        courseLevelFilter.addEventListener('change', () => {
            filterCourses();
        });
    }
    
    const courseStatusFilter = document.getElementById('courseStatusFilter');
    if (courseStatusFilter) {
        courseStatusFilter.addEventListener('change', () => {
            filterCourses();
        });
    }
    
    // Setup event listeners for enrollment management
    const enrollmentSearchInput = document.getElementById('enrollmentSearch');
    if (enrollmentSearchInput) {
        enrollmentSearchInput.addEventListener('input', (e) => {
            filterEnrollments(e.target.value);
        });
    }
    
    console.log('Admin page initialized successfully');
});

// Filter courses based on search input
function filterCourses(searchTerm = '') {
    const rows = document.querySelectorAll('#coursesTable tbody tr');
    const term = searchTerm.toLowerCase();
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
}

// Edit course function
async function editCourse(id) {
    try {
        // Fetch the course details
        const response = await fetch(`${API_BASE_URL}/courses/${id}`);
        const course = await response.json();
        
        if (!response.ok) {
            throw new Error('Failed to fetch course details');
        }
        
        // Populate the form with course data
        const form = document.getElementById('addCourseForm');
        form.elements['title'].value = course.title;
        form.elements['description'].value = course.description;
        form.elements['category'].value = course.category;
        form.elements['price'].value = course.price;
        form.elements['duration'].value = course.duration ? course.duration.replace(' weeks', '') : '';
        form.elements['level'].value = course.level;
        
        // Change the form to update mode
        form.dataset.editId = id;
        form.querySelector('button[type="submit"]').textContent = 'Update Course';
        
        // Show the modal
        document.getElementById('addCourseModal').style.display = 'block';
    } catch (error) {
        console.error('Error editing course:', error);
        showMessage(error.message || 'Failed to edit course', 'error');
    }
}

// Delete course function
async function deleteCourse(id) {
    if (!confirm('Are you sure you want to delete this course?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.title || 'Failed to delete course');
        }
        
        showMessage('Course deleted successfully!', 'success');
        loadCourses();
    } catch (error) {
        console.error('Error deleting course:', error);
        showMessage(error.message || 'Failed to delete course', 'error');
    }
}

// User Management Functions - Enhanced for .NET Backend Integration
async function loadUsers() {
    try {
        const token = localStorage.getItem('authToken');
        
        console.log('Loading users with token:', token ? 'Token present' : 'No token');
        
        // If no token, show error but don't redirect
        if (!token) {
            showMessage('Please log in as admin to manage users', 'error');
            return;
        }
        
        // Use the enhanced admin endpoint for detailed user data
        const response = await fetch(`${API_BASE_URL}/users/admin/detailed`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                showMessage('Access denied. Admin privileges required to manage users.', 'error');
                return;
            }
            // Fallback to regular users endpoint if detailed endpoint fails
            const fallbackResponse = await fetch(`${API_BASE_URL}/users`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!fallbackResponse.ok) {
                throw new Error(`Failed to fetch users (${fallbackResponse.status})`);
            }
            
            const users = await fallbackResponse.json();
            console.log('Users loaded (fallback):', users.length);
            displayUsers(users);
            return;
        }
        
        const users = await response.json();
        console.log('Users loaded (detailed):', users.length);
        displayUsers(users);
        
        // Load user statistics for dashboard
        await loadUserStats();
    } catch (error) {
        console.error('Error loading users:', error);
        showMessage(error.message || 'Failed to load users', 'error');
    }
}

function displayUsers(users) {
    const tbody = document.querySelector('#usersTable tbody');
    if (!tbody) return;

    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.id}</td>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td><span class="user-type-badge type-${user.userType.toLowerCase()}">${user.userType}</span></td>
            <td>${new Date(user.registrationDate).toLocaleDateString()}</td>
            <td><span class="status-badge status-${user.isActive ? 'active' : 'inactive'}">
                ${user.isActive ? 'Active' : 'Inactive'}
            </span></td>
            <td>
                <button onclick="editUser(${user.id})" class="btn btn-secondary" title="Edit User">✏️ Edit</button>
                <button onclick="toggleUserStatus(${user.id}, ${!user.isActive})" class="btn btn-${user.isActive ? 'warning' : 'success'}" title="${user.isActive ? 'Deactivate' : 'Activate'} User">
                    ${user.isActive ? '⏸️ Deactivate' : '▶️ Activate'}
                </button>
                <button onclick="deleteUser(${user.id})" class="btn btn-danger" title="Delete User">🗑️ Delete</button>
            </td>
        </tr>
    `).join('');
}

// Edit user function - opens modal with user data pre-filled
function editUser(userId) {
    console.log('Editing user with ID:', userId);
    
    // Find the user data from the current users list by iterating through rows
    const tableRows = document.querySelectorAll('#usersTable tbody tr');
    let userData = null;
    
    for (let row of tableRows) {
        const cells = row.querySelectorAll('td');
        if (cells.length > 0 && cells[0].textContent.trim() == userId) {
            // Extract user type from the badge
            const userTypeBadge = cells[3].querySelector('.user-type-badge');
            const userType = userTypeBadge ? userTypeBadge.textContent.trim() : cells[3].textContent.trim();
            
            // Extract status from the badge
            const statusBadge = cells[5].querySelector('.status-badge');
            const isActive = statusBadge ? statusBadge.textContent.trim() === 'Active' : false;
            
            userData = {
                id: userId,
                name: cells[1].textContent.trim(),
                email: cells[2].textContent.trim(),
                userType: userType,
                isActive: isActive
            };
            break;
        }
    }
    
    if (!userData) {
        console.error('User not found for ID:', userId);
        showMessage('User not found', 'error');
        return;
    }
    
    console.log('User data for editing:', userData);
    
    // Open the modal and populate with user data
    openAddUserModal(userData);
}

// Function to open the add/edit user modal
function openAddUserModal(userData = null) {
    const modal = document.getElementById('addUserModal');
    const modalTitle = document.getElementById('userModalTitle');
    const userIdField = document.getElementById('userId');
    const nameField = document.getElementById('newUserName');
    const emailField = document.getElementById('newUserEmail');
    const passwordField = document.getElementById('newUserPassword');
    const userTypeField = document.getElementById('newUserType');
    
    if (!modal) {
        console.error('Add user modal not found');
        return;
    }
    
    // Clear any previous error messages
    document.querySelectorAll('.error').forEach(error => error.textContent = '');
    
    if (userData) {
        // Edit mode - populate form with existing data
        modalTitle.textContent = 'Edit User';
        userIdField.value = userData.id;
        nameField.value = userData.name;
        emailField.value = userData.email;
        passwordField.value = ''; // Don't pre-fill password for security
        passwordField.placeholder = 'Leave blank to keep current password';
        passwordField.required = false; // Make password optional for edits
        userTypeField.value = userData.userType.toLowerCase();
    } else {
        // Add mode - clear form
        modalTitle.textContent = 'Add New User';
        userIdField.value = '';
        nameField.value = '';
        emailField.value = '';
        passwordField.value = '';
        passwordField.placeholder = 'Enter password (min 6 characters)';
        passwordField.required = true; // Password required for new users
        userTypeField.value = '';
    }
    
    // Show the modal
    modal.style.display = 'block';
}

// Function to handle form submission for add/edit user
async function addUser(event) {
    event.preventDefault();
    
    const userIdField = document.getElementById('userId');
    const nameField = document.getElementById('newUserName');
    const emailField = document.getElementById('newUserEmail');
    const passwordField = document.getElementById('newUserPassword');
    const userTypeField = document.getElementById('newUserType');
    
    const userId = userIdField.value ? parseInt(userIdField.value) : null;
    const userData = {
        name: nameField.value.trim(),
        email: emailField.value.trim(),
        password: passwordField.value,
        userType: userTypeField.value,
        isActive: true
    };
    
    console.log('Form submission:', { userId, userData });
    
    try {
        await saveUser(userData, userId);
    } catch (error) {
        console.error('Error in addUser:', error);
        // Error is already handled in saveUser function
    }
}

async function saveUser(userData, userId = null) {
    try {
        const token = localStorage.getItem('authToken');
        
        console.log('Attempting to save user:', { userData, userId, token: token ? 'Present' : 'Missing' });
        
        if (!token) {
            throw new Error('Authentication token missing. Please login as admin.');
        }
        
        // Use standard endpoints that exist in our backend
        const url = userId ? `${API_BASE_URL}/users/${userId}` : `${API_BASE_URL}/users`;
        const method = userId ? 'PUT' : 'POST';

        // Format data according to backend DTOs
        const requestData = {
            name: userData.name,
            email: userData.email,
            userType: userData.userType,
            isActive: userData.isActive !== undefined ? userData.isActive : true
        };
        
        // For updates, only include password if it's provided and valid
        if (userId) {
            // Update operation - include ID and only add password if provided
            requestData.id = userId;
            if (userData.password && userData.password.length >= 6) {
                requestData.password = userData.password;
            }
        } else {
            // Create operation - password is required
            if (!userData.password || userData.password.length < 6) {
                throw new Error('Password is required and must be at least 6 characters long');
            }
            requestData.password = userData.password;
        }

        console.log('Request details:', { url, method, requestData });

        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(requestData)
        });

        console.log('Response status:', response.status);
        
        if (!response.ok) {
            let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.message || errorData.title || errorMessage;
                console.error('Error response:', errorData);
            } catch (e) {
                console.error('Could not parse error response:', e);
            }
            throw new Error(errorMessage);
        }

        const result = await response.json();
        console.log('Save successful:', result);
        showMessage(`User ${userId ? 'updated' : 'created'} successfully!`, 'success');
        loadUsers();
        document.getElementById('addUserModal').style.display = 'none';
        return result;
    } catch (error) {
        console.error('Error saving user:', error);
        showMessage(error.message || 'Failed to save user', 'error');
        throw error;
    }
}

async function deleteUser(userId) {
    console.log('deleteUser function called with userId:', userId);
    
    // Enhanced confirmation dialog
    const confirmMessage = `Are you sure you want to delete user with ID ${userId}?\n\nThis action cannot be undone.`;
    if (!confirm(confirmMessage)) {
        console.log('User cancelled delete operation');
        return;
    }

    try {
        const token = localStorage.getItem('authToken');
        
        console.log('Attempting to delete user:', { 
            userId: userId, 
            userIdType: typeof userId,
            token: token ? 'Present' : 'Missing',
            apiUrl: `${API_BASE_URL}/users/${userId}`
        });
        
        if (!token) {
            throw new Error('Authentication token missing. Please login as admin.');
        }
        
        // Show loading state
        showMessage('Deleting user...', 'info');
        
        const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Delete response:', {
            status: response.status,
            statusText: response.statusText,
            ok: response.ok,
            headers: Object.fromEntries(response.headers.entries())
        });

        if (!response.ok) {
            let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.message || errorData.title || errorMessage;
                console.error('Delete error response:', errorData);
            } catch (e) {
                console.error('Could not parse delete error response:', e);
                // For 204 No Content responses, this is expected
                if (response.status === 204) {
                    console.log('Delete successful (204 No Content)');
                    showMessage('User deleted successfully!', 'success');
                    await loadUsers();
                    return;
                }
            }
            throw new Error(errorMessage);
        }

        // Handle successful delete (200 or 204)
        if (response.status === 204 || response.status === 200) {
            console.log('Delete successful');
            showMessage('User deleted successfully!', 'success');
            await loadUsers();
        } else {
            console.warn('Unexpected success status:', response.status);
            showMessage('User deleted successfully!', 'success');
            await loadUsers();
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showMessage(error.message || 'Failed to delete user', 'error');
    }
}

// Load user statistics from .NET backend
async function loadUserStats() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/users/admin/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const stats = await response.json();
            updateDashboardStats(stats);
        }
    } catch (error) {
        console.error('Error loading user stats:', error);
    }
}

// Update dashboard statistics
function updateDashboardStats(stats) {
    const totalUsersEl = document.getElementById('totalUsers');
    const activeUsersEl = document.getElementById('activeUsers');
    
    if (totalUsersEl) totalUsersEl.textContent = stats.totalUsers || 0;
    if (activeUsersEl) activeUsersEl.textContent = stats.activeUsers || 0;
    
    // Update other stats if elements exist
    const adminUsersEl = document.getElementById('adminUsers');
    const teacherUsersEl = document.getElementById('teacherUsers');
    const studentUsersEl = document.getElementById('studentUsers');
    
    if (adminUsersEl) adminUsersEl.textContent = stats.adminUsers || 0;
    if (teacherUsersEl) teacherUsersEl.textContent = stats.teacherUsers || 0;
    if (studentUsersEl) studentUsersEl.textContent = stats.studentUsers || 0;
}

// Toggle user active status using .NET backend
async function toggleUserStatus(userId, newStatus) {
    try {
        const token = localStorage.getItem('authToken');
        
        // First get the current user data
        const userResponse = await fetch(`${API_BASE_URL}/users/${userId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!userResponse.ok) {
            throw new Error('Failed to fetch user data');
        }
        
        const user = await userResponse.json();
        
        // Update the user with new status
        const updateResponse = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                name: user.name,
                email: user.email,
                userType: user.userType,
                isActive: newStatus
            })
        });
        
        if (!updateResponse.ok) {
            const error = await updateResponse.json();
            throw new Error(error.message || 'Failed to update user status');
        }
        
        showMessage(`User ${newStatus ? 'activated' : 'deactivated'} successfully!`, 'success');
        loadUsers();
    } catch (error) {
        console.error('Error toggling user status:', error);
        showMessage(error.message || 'Failed to update user status', 'error');
    }
}

// Enhanced search with .NET backend integration
async function searchUsers(searchTerm = '', userType = '', isActive = null) {
    try {
        const token = localStorage.getItem('authToken');
        
        // Build query parameters
        const params = new URLSearchParams();
        if (searchTerm) params.append('searchTerm', searchTerm);
        if (userType) params.append('userType', userType);
        if (isActive !== null) params.append('isActive', isActive);
        params.append('page', '1');
        params.append('pageSize', '50');
        
        const response = await fetch(`${API_BASE_URL}/users/search?${params.toString()}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Search failed');
        }
        
        const result = await response.json();
        displayUsers(result.users || result);
    } catch (error) {
        console.error('Error searching users:', error);
        // Fallback to client-side filtering
        filterUsers(searchTerm);
    }
}

function filterUsers(searchTerm = '') {
    const userTypeFilter = document.getElementById('userTypeFilter')?.value || '';
    
    // Use backend search if available
    if (searchTerm || userTypeFilter) {
        searchUsers(searchTerm, userTypeFilter);
        return;
    }
    
    // Fallback to client-side filtering
    const rows = document.querySelectorAll('#usersTable tbody tr');
    const term = searchTerm.toLowerCase();
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
}

// Enrollment Management Functions
async function loadEnrollments() {
    try {
        const response = await fetch(`${API_BASE_URL}/enrollments`);
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.title || 'Failed to fetch enrollments');
        }
        
        const enrollments = await response.json();
        displayEnrollments(enrollments);
    } catch (error) {
        console.error('Error loading enrollments:', error);
        showMessage(error.message || 'Failed to load enrollments. Please try again.', 'error');
    }
}

function displayEnrollments(enrollments) {
    const tbody = document.querySelector('#enrollmentsTableBody');
    if (!tbody) return;

    tbody.innerHTML = enrollments.map(enrollment => {
        const statusClass = enrollment.status.toLowerCase();
        const statusBadge = `<span class="status-badge status-${statusClass}">${enrollment.status}</span>`;
        
        let actionButtons = `<button class="btn btn-secondary" onclick="viewProgress(${enrollment.id})">View Progress</button>`;
        
        if (enrollment.status === 'Active') {
            actionButtons += ` <button class="btn btn-danger" onclick="cancelEnrollment(${enrollment.id})">Cancel</button>`;
        } else if (enrollment.status === 'Completed') {
            actionButtons += ` <button class="btn btn-success" onclick="issueCertificate(${enrollment.id})">Issue Certificate</button>`;
        }
        
        return `
            <tr>
                <td>${enrollment.userName}</td>
                <td>${enrollment.userEmail || 'N/A'}</td>
                <td>${enrollment.courseTitle}</td>
                <td>${new Date(enrollment.enrollmentDate).toLocaleDateString()}</td>
                <td>${enrollment.progress}%</td>
                <td>${statusBadge}</td>
                <td>${actionButtons}</td>
            </tr>
        `;
    }).join('');
}

async function viewProgress(enrollmentId) {
    try {
        const response = await fetch(`${API_BASE_URL}/enrollments/${enrollmentId}/details`);
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.title || 'Failed to fetch enrollment details');
        }
        
        const enrollment = await response.json();
        
        // Create a modal or alert to show progress details
        const progressInfo = `
            Student: ${enrollment.userName}
            Course: ${enrollment.courseTitle}
            Progress: ${enrollment.progress}%
            Status: ${enrollment.status}
            Enrollment Date: ${new Date(enrollment.enrollmentDate).toLocaleDateString()}
            ${enrollment.completionDate ? `Completion Date: ${new Date(enrollment.completionDate).toLocaleDateString()}` : ''}
        `;
        
        alert(`Progress Details:\n\n${progressInfo}`);
        
    } catch (error) {
        console.error('Error viewing progress:', error);
        showMessage(error.message || 'Failed to load progress details.', 'error');
    }
}

async function cancelEnrollment(enrollmentId) {
    if (!confirm('Are you sure you want to cancel this enrollment?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/enrollments/${enrollmentId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: 'Dropped' })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to cancel enrollment');
        }
        
        showMessage('Enrollment cancelled successfully', 'success');
        loadEnrollments(); // Reload the enrollments table
        
    } catch (error) {
        console.error('Error cancelling enrollment:', error);
        showMessage(error.message || 'Failed to cancel enrollment.', 'error');
    }
}

async function issueCertificate(enrollmentId) {
    if (!confirm('Are you sure you want to issue a certificate for this enrollment?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/enrollments/${enrollmentId}/certificate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to issue certificate');
        }
        
        const result = await response.json();
        
        const certificateInfo = `
            Certificate issued successfully!
            
            Student: ${result.certificateInfo.studentName}
            Course: ${result.certificateInfo.courseName}
            Completion Date: ${new Date(result.certificateInfo.completionDate).toLocaleDateString()}
            Issue Date: ${new Date(result.certificateInfo.issueDate).toLocaleDateString()}
        `;
        
        alert(certificateInfo);
        showMessage('Certificate issued successfully', 'success');
        
    } catch (error) {
        console.error('Error issuing certificate:', error);
        showMessage(error.message || 'Failed to issue certificate.', 'error');
    }
}

function filterEnrollments(searchTerm = '') {
    const searchInput = document.getElementById('enrollmentSearch');
    const statusFilter = document.getElementById('enrollmentStatusFilter');
    
    if (!searchTerm && searchInput) {
        searchTerm = searchInput.value.toLowerCase();
    }
    
    const statusFilter_value = statusFilter ? statusFilter.value.toLowerCase() : '';
    
    const rows = document.querySelectorAll('#enrollmentsTableBody tr');
    
    rows.forEach(row => {
        const studentName = row.cells[0].textContent.toLowerCase();
        const courseName = row.cells[2].textContent.toLowerCase();
        const status = row.cells[5].textContent.toLowerCase();
        
        const matchesSearch = studentName.includes(searchTerm) || courseName.includes(searchTerm);
        const matchesStatus = !statusFilter_value || status.includes(statusFilter_value);
        
        row.style.display = matchesSearch && matchesStatus ? '' : 'none';
    });
}

// Helper function to show messages
function showMessage(message, type = 'info') {
    console.log(`${type.toUpperCase()}: ${message}`);
    // You can enhance this to show actual UI notifications
}

// Expose functions to global scope for onclick handlers
window.deleteUser = deleteUser;
window.editUser = editUser;
window.toggleUserStatus = toggleUserStatus;

// Expose course management functions to global scope
window.editCourse = editCourse;
window.deleteCourse = deleteCourse;
window.viewCourseDetails = viewCourseDetails;
window.openAddCourseModal = openAddCourseModal;
window.saveCourse = saveCourse;
window.openAddUserModal = openAddUserModal;
window.filterUsers = filterUsers;
window.loadUserStats = loadUserStats;
window.viewProgress = viewProgress;
window.cancelEnrollment = cancelEnrollment;
window.issueCertificate = issueCertificate;
window.filterEnrollments = filterEnrollments;
window.addUser = addUser;
window.loadUsers = loadUsers;
window.loadEnrollments = loadEnrollments;
window.searchUsers = searchUsers;
window.saveUser = saveUser;

// Course management functions
window.loadCourses = loadCourses;
window.openAddCourseModal = openAddCourseModal;
window.saveCourse = saveCourse;
window.editCourse = editCourse;
window.deleteCourse = deleteCourse;
window.viewCourseDetails = viewCourseDetails;
window.filterCourses = filterCourses;
window.loadCourseStats = loadCourseStats;

// Debug: Confirm functions are exposed
console.log('Global functions exposed:', {
    deleteUser: typeof window.deleteUser,
    editUser: typeof window.editUser,
    toggleUserStatus: typeof window.toggleUserStatus
});
