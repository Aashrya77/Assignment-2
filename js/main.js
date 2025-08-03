// EduHub - Main JavaScript File
// API Base URL for .NET backend
const API_BASE_URL = 'http://localhost:5000/api'; // EduHub .NET backend

// Helper function to make API requests
async function apiRequest(endpoint, options = {}) {
    const defaultOptions = {
        credentials: 'include', // Important for cookies if using authentication
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        },
        ...options
    };

    // Add authorization header if token exists
    const token = localStorage.getItem('authToken');
    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, defaultOptions);
        
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Request failed');
        }
        
        // For DELETE requests that might not return content
        if (response.status === 204) return null;
        
        return await response.json();
    } catch (error) {
        console.error('API request failed:', error);
        showMessage(error.message || 'An error occurred. Please try again.', 'error');
        throw error;
    }
}

// Global variables
let currentUser = null;
let courses = [];
let users = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Check if user is logged in
    checkAuthStatus();
    
    // Load initial data
    loadCourses();
    
    // Initialize event listeners
    setupEventListeners();
}

function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const userName = localStorage.getItem('userName');
    const userEmail = localStorage.getItem('userEmail');
    const userType = localStorage.getItem('userType');
    
    // Quick UI update based on localStorage data
    if (token && userName) {
        currentUser = {
            name: userName,
            email: userEmail,
            userType: userType
        };
        updateUIForLoggedInUser();
    } else {
        updateUIForLoggedOutUser();
    }
    
    if (token) {
        // Validate token with backend
        fetch(`${API_BASE_URL}/auth/validate`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.isValid) {
                currentUser = data.user;
                updateUIForLoggedInUser();
            } else {
                localStorage.removeItem('authToken');
                localStorage.removeItem('isLoggedIn');
                localStorage.removeItem('userEmail');
                localStorage.removeItem('userName');
                localStorage.removeItem('userType');
                currentUser = null;
                updateUIForLoggedOutUser();
            }
        })
        .catch(error => {
            console.error('Auth validation error:', error);
            localStorage.removeItem('authToken');
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('userEmail');
            localStorage.removeItem('userName');
            localStorage.removeItem('userType');
            currentUser = null;
            updateUIForLoggedOutUser();
        });
    } else {
        // No token found, user is logged out
        currentUser = null;
        updateUIForLoggedOutUser();
    }
}

function updateUIForLoggedInUser() {
    const loggedOutButtons = document.getElementById('loggedOutButtons');
    const loggedInButtons = document.getElementById('loggedInButtons');
    const userNameSpan = document.querySelector('.user-name');
    const adminBtn = document.getElementById('adminBtn');
    
    if (loggedOutButtons && loggedInButtons) {
        // Hide logged out buttons, show logged in buttons
        loggedOutButtons.style.display = 'none';
        loggedInButtons.style.display = 'flex';
        
        // Update user name
        if (userNameSpan && currentUser) {
            userNameSpan.textContent = currentUser.name || currentUser.userName || 'User';
        }
        
        // Show admin button if user is admin
        if (adminBtn && currentUser && (currentUser.userType === 'admin' || currentUser.role === 'admin')) {
            adminBtn.style.display = 'inline-block';
        }
    }
}

function updateUIForLoggedOutUser() {
    const loggedOutButtons = document.getElementById('loggedOutButtons');
    const loggedInButtons = document.getElementById('loggedInButtons');
    const adminBtn = document.getElementById('adminBtn');
    
    if (loggedOutButtons && loggedInButtons) {
        // Show logged out buttons, hide logged in buttons
        loggedOutButtons.style.display = 'flex';
        loggedInButtons.style.display = 'none';
        
        // Hide admin button
        if (adminBtn) {
            adminBtn.style.display = 'none';
        }
    }
}

// Authentication functions
async function login(email, password) {
    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        currentUser = data.user;
        updateUIForLoggedInUser();
        showMessage('Login successful!', 'success');
        closeModal('loginModal');
        return true;
    } catch (error) {
        // Error is already shown by apiRequest
        return false;
    }
}

async function register(userData) {
    try {
        await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        
        showMessage('Registration successful! Logging you in...', 'success');
        closeModal('registerModal');

        // Automatically log the user in after successful registration
        const loggedIn = await login(userData.email, userData.password);
        return loggedIn;

    } catch (error) {
        // Error is already shown by apiRequest
        return false;
    }
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    localStorage.removeItem('userType');
    currentUser = null;
    window.location.href = 'index.html';
}

// Make logout function globally accessible
window.logout = logout;

// Course management functions
async function loadCourses() {
    try {
        showLoading(true);
        const courses = await apiRequest('/courses');
        displayCourses(courses);
    } catch (error) {
        console.error('Error loading courses:', error);
    }
}

function displayCourses(coursesToDisplay) {
    const coursesGrid = document.getElementById('coursesGrid');
    if (!coursesGrid) return;

    coursesGrid.innerHTML = coursesToDisplay.map(course => `
        <div class="course-card" data-category="${course.category}">
            <div class="course-image" style="height: 200px; background: ${course.gradient}; border-radius: 10px 10px 0 0; display: flex; align-items: center; justify-content: center; color: white; font-size: 3rem;">
                ${course.icon}
            </div>
            <div class="course-content" style="padding: 1.5rem;">
                <h3>${course.title}</h3>
                <p>${course.description}</p>
                <div class="course-meta">
                    <span class="course-price">${course.price}</span>
                    <div class="course-rating">
                        <span>⭐ ${course.rating}</span>
                        <span>(${course.students} students)</span>
                    </div>
                </div>
                <button onclick="enrollInCourse(${course.id})" class="btn" style="width: 100%; margin-top: 1rem;">
                    Enroll Now
                </button>
            </div>
        </div>
    `).join('');
}

async function enrollInCourse(courseId) {
    if (!currentUser) {
        showMessage('Please log in to enroll in courses', 'error');
        openModal('loginModal');
        return;
    }

    try {
        await apiRequest('/enrollments', {
            method: 'POST',
            body: JSON.stringify({ courseId, userId: currentUser.id })
        });

        showMessage('Successfully enrolled in the course!', 'success');
        // Refresh courses to update enrollment status
        loadCourses();
    } catch (error) {
        console.error('Enrollment error:', error);
        // Error message is already shown by apiRequest
    }
}

// Utility functions
function setupEventListeners() {
    // Navigation
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            if (this.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                showSection(this.getAttribute('href').substring(1));
            }
        });
    });

    // Course filtering
    const categoryButtons = document.querySelectorAll('.category-btn');
    categoryButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const category = this.dataset.category;
            filterCourses(category);
        });
    });
}

function showSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));

    // Show target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }
}

function filterCourses(category) {
    const filteredCourses = category === 'all' ? courses : courses.filter(course => course.category === category);
    displayCourses(filteredCourses);

    // Update active button
    const categoryButtons = document.querySelectorAll('.category-btn');
    categoryButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-category="${category}"]`).classList.add('active');
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

function showMessage(message, type) {
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 2rem;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 9999;
        animation: slideIn 0.3s ease;
        ${type === 'success' ? 'background: #28a745;' : 'background: #dc3545;'}
    `;

    document.body.appendChild(messageDiv);

    // Remove after 3 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Loading spinner functions
function showLoading(show = true) {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        spinner.style.display = show ? 'flex' : 'none';
    }
}

function hideLoading() {
    showLoading(false);
}

// Form validation
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    return password.length >= 8;
}

function validateForm(formData) {
    const errors = [];

    if (!formData.email || !validateEmail(formData.email)) {
        errors.push('Please enter a valid email address');
    }

    if (!formData.password || !validatePassword(formData.password)) {
        errors.push('Password must be at least 8 characters long');
    }

    return errors;
}
