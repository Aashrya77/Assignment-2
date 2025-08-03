// Admin Course Management JavaScript
class AdminCourseManager {
    constructor() {
        this.apiBaseUrl = 'http://localhost:5000/api';
        this.courses = [];
        this.currentPage = 1;
        this.pageSize = 10;
        this.totalCourses = 0;
        this.currentFilter = '';
        this.currentSort = 'title';
        this.sortDirection = 'asc';
        
        this.init();
    }

    async init() {
        await this.loadCourses();
        this.setupEventListeners();
        this.updateCourseStats();
    }

    // Get auth token from localStorage
    getAuthToken() {
        return localStorage.getItem('authToken') || 'test-admin-token';
    }

    // Get auth headers
    getAuthHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getAuthToken()}`
        };
    }

    // Setup event listeners
    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('courseSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.currentFilter = e.target.value;
                this.currentPage = 1;
                this.loadCourses();
            });
        }

        // Sort functionality
        const sortSelect = document.getElementById('sortCourses');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                const [field, direction] = e.target.value.split('-');
                this.currentSort = field;
                this.sortDirection = direction;
                this.loadCourses();
            });
        }



        // Add course button
        const addCourseBtn = document.getElementById('addCourseBtn');
        if (addCourseBtn) {
            addCourseBtn.addEventListener('click', () => this.showAddCourseModal());
        }

        // Form submissions
        const courseForm = document.getElementById('courseForm');
        if (courseForm) {
            courseForm.addEventListener('submit', (e) => this.handleCourseFormSubmit(e));
        }

        // View toggle buttons
        const cardViewBtn = document.getElementById('cardViewBtn');
        const tableViewBtn = document.getElementById('tableViewBtn');
        
        if (cardViewBtn) {
            cardViewBtn.addEventListener('click', () => this.switchView('card'));
        }
        if (tableViewBtn) {
            tableViewBtn.addEventListener('click', () => this.switchView('table'));
        }
    }

    // Load courses from API
    async loadCourses() {
        try {
            console.log('Loading courses...');
            
            let url = `${this.apiBaseUrl}/courses`;
            const params = new URLSearchParams();
            
            if (this.currentFilter) {
                params.append('search', this.currentFilter);
            }
            params.append('page', this.currentPage);
            params.append('pageSize', this.pageSize);
            params.append('sortBy', this.currentSort);
            params.append('sortDirection', this.sortDirection);
            
            if (params.toString()) {
                url += `?${params.toString()}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: this.getAuthHeaders()
            });

            console.log('Courses API response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Courses loaded:', data);
            
            // Handle both array response and paginated response
            if (Array.isArray(data)) {
                this.courses = data;
                this.totalCourses = data.length;
            } else {
                this.courses = data.courses || data.data || [];
                this.totalCourses = data.total || this.courses.length;
            }

            this.renderCourses();
            this.updatePagination();
            
        } catch (error) {
            console.error('Error loading courses:', error);
            this.showError('Failed to load courses. Please try again.');
        }
    }

    // Render courses in the current view
    renderCourses() {
        const currentView = this.getCurrentView();
        if (currentView === 'card') {
            this.renderCoursesCard();
        } else {
            this.renderCoursesTable();
        }
    }

    // Get current view mode
    getCurrentView() {
        const cardView = document.getElementById('coursesCardView');
        const tableView = document.getElementById('coursesTableView');
        
        if (cardView && !cardView.classList.contains('d-none')) {
            return 'card';
        }
        return 'table';
    }

    // Switch between card and table view
    switchView(viewType) {
        const cardView = document.getElementById('coursesCardView');
        const tableView = document.getElementById('coursesTableView');
        const cardViewBtn = document.getElementById('cardViewBtn');
        const tableViewBtn = document.getElementById('tableViewBtn');

        if (viewType === 'card') {
            cardView?.classList.remove('d-none');
            tableView?.classList.add('d-none');
            cardViewBtn?.classList.add('active');
            tableViewBtn?.classList.remove('active');
        } else {
            cardView?.classList.add('d-none');
            tableView?.classList.remove('d-none');
            cardViewBtn?.classList.remove('active');
            tableViewBtn?.classList.add('active');
        }

        this.renderCourses();
    }

    // Render courses in card view
    renderCoursesCard() {
        const container = document.getElementById('coursesCardContainer');
        if (!container) return;

        if (this.courses.length === 0) {
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-book fa-3x text-muted mb-3"></i>
                    <p class="text-muted">No courses found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.courses.map(course => `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card course-card h-100">
                    <img src="${course.imageUrl || '/images/default-course.jpg'}" class="card-img-top" alt="${this.escapeHtml(course.title)}">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${this.escapeHtml(course.title)}</h5>
                        <p class="card-text text-muted small">${this.escapeHtml(course.description?.substring(0, 100) || '')}...</p>
                        <div class="course-meta mb-3">
                            <span class="badge bg-primary me-2">${this.escapeHtml(course.category || 'General')}</span>
                            <span class="badge bg-secondary">${this.escapeHtml(course.level || 'Beginner')}</span>
                        </div>
                        <div class="course-stats mb-3">
                            <small class="text-muted">
                                <i class="fas fa-users me-1"></i> ${course.enrolledStudents || 0} students
                                <i class="fas fa-clock ms-3 me-1"></i> ${course.duration || 0}h
                                <i class="fas fa-dollar-sign ms-3 me-1"></i> ${course.price || 0}
                            </small>
                        </div>
                        <div class="mt-auto">
                            <div class="btn-group w-100">
                                <button class="btn btn-outline-primary btn-sm" onclick="adminCourseManager.viewCourse(${course.id})">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="btn btn-outline-warning btn-sm" onclick="adminCourseManager.editCourse(${course.id})">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-outline-danger btn-sm" onclick="adminCourseManager.deleteCourse(${course.id})">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    // Render courses in table view
    renderCoursesTable() {
        const tbody = document.getElementById('coursesTableBody');
        if (!tbody) return;

        if (this.courses.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-4">
                        <i class="fas fa-book fa-3x text-muted mb-3"></i>
                        <p class="text-muted">No courses found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.courses.map(course => `
            <tr>
                <td>
                    <input type="checkbox" class="form-check-input course-checkbox" value="${course.id}">
                </td>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${course.imageUrl || '/images/default-course.jpg'}" class="course-thumb me-2" alt="${this.escapeHtml(course.title)}">
                        <div>
                            <div class="fw-bold">${this.escapeHtml(course.title)}</div>
                            <small class="text-muted">${this.escapeHtml(course.category || 'General')}</small>
                        </div>
                    </div>
                </td>
                <td>${this.escapeHtml(course.instructorName || 'TBA')}</td>
                <td>
                    <span class="badge ${course.isActive ? 'bg-success' : 'bg-danger'}">
                        ${course.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>${course.enrolledStudents || 0}</td>
                <td>$${course.price || 0}</td>
                <td>${this.formatDate(course.createdDate)}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="adminCourseManager.viewCourse(${course.id})" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-outline-warning" onclick="adminCourseManager.editCourse(${course.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="adminCourseManager.deleteCourse(${course.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Update course statistics
    async updateCourseStats() {
        try {
            // Calculate stats from loaded courses
            const totalCourses = this.courses.length;
            const activeCourses = this.courses.filter(c => c.isActive).length;
            const totalStudents = this.courses.reduce((sum, c) => sum + (c.enrolledStudents || 0), 0);
            const totalRevenue = this.courses.reduce((sum, c) => sum + ((c.price || 0) * (c.enrolledStudents || 0)), 0);

            this.renderCourseStats({
                totalCourses,
                activeCourses,
                totalStudents,
                totalRevenue
            });
        } catch (error) {
            console.error('Error updating course stats:', error);
        }
    }

    // Render course statistics
    renderCourseStats(stats) {
        const elements = {
            totalCourses: document.getElementById('totalCourses'),
            activeCourses: document.getElementById('activeCourses'),
            totalStudents: document.getElementById('totalStudents'),
            totalRevenue: document.getElementById('totalRevenue')
        };

        if (elements.totalCourses) elements.totalCourses.textContent = stats.totalCourses || 0;
        if (elements.activeCourses) elements.activeCourses.textContent = stats.activeCourses || 0;
        if (elements.totalStudents) elements.totalStudents.textContent = stats.totalStudents || 0;
        if (elements.totalRevenue) elements.totalRevenue.textContent = `$${stats.totalRevenue || 0}`;
    }

    // Show add course modal
    showAddCourseModal() {
        const modal = new bootstrap.Modal(document.getElementById('courseModal'));
        document.getElementById('courseModalTitle').textContent = 'Add New Course';
        document.getElementById('courseForm').reset();
        document.getElementById('courseId').value = '';
        modal.show();
    }

    // View course details
    async viewCourse(courseId) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/courses/${courseId}`, {
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                const course = await response.json();
                this.showCourseDetailsModal(course);
            } else {
                this.showError('Failed to load course details');
            }
        } catch (error) {
            console.error('Error viewing course:', error);
            this.showError('Failed to load course details');
        }
    }

    // Show course details modal
    showCourseDetailsModal(course) {
        const modalHtml = `
            <div class="modal fade" id="courseDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Course Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-4">
                                    <img src="${course.imageUrl || '/images/default-course.jpg'}" class="img-fluid rounded" alt="${this.escapeHtml(course.title)}">
                                </div>
                                <div class="col-md-8">
                                    <h4>${this.escapeHtml(course.title)}</h4>
                                    <p class="text-muted">${this.escapeHtml(course.description || '')}</p>
                                    <div class="row">
                                        <div class="col-sm-6">
                                            <p><strong>Category:</strong> ${this.escapeHtml(course.category || 'General')}</p>
                                            <p><strong>Level:</strong> ${this.escapeHtml(course.level || 'Beginner')}</p>
                                            <p><strong>Duration:</strong> ${course.duration || 0} hours</p>
                                        </div>
                                        <div class="col-sm-6">
                                            <p><strong>Price:</strong> $${course.price || 0}</p>
                                            <p><strong>Instructor:</strong> ${this.escapeHtml(course.instructorName || 'TBA')}</p>
                                            <p><strong>Students:</strong> ${course.enrolledStudents || 0}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-primary" onclick="adminCourseManager.editCourse(${course.id})" data-bs-dismiss="modal">Edit Course</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        const existingModal = document.getElementById('courseDetailsModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Add new modal to body
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('courseDetailsModal'));
        modal.show();
    }

    // Edit course
    async editCourse(courseId) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/courses/${courseId}`, {
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                const course = await response.json();
                this.showEditCourseModal(course);
            } else {
                this.showError('Failed to load course for editing');
            }
        } catch (error) {
            console.error('Error loading course for edit:', error);
            this.showError('Failed to load course for editing');
        }
    }

    // Show edit course modal
    showEditCourseModal(course) {
        const modal = new bootstrap.Modal(document.getElementById('courseModal'));
        document.getElementById('courseModalTitle').textContent = 'Edit Course';
        
        // Populate form fields
        document.getElementById('courseId').value = course.id;
        document.getElementById('courseTitle').value = course.title || '';
        document.getElementById('courseDescription').value = course.description || '';
        document.getElementById('courseCategory').value = course.category || '';
        document.getElementById('coursePrice').value = course.price || '';
        document.getElementById('courseDuration').value = course.duration || '';
        document.getElementById('courseLevel').value = course.level || '';
        document.getElementById('courseImageUrl').value = course.imageUrl || '';
        document.getElementById('courseMaxStudents').value = course.maxStudents || 0;
        document.getElementById('coursePrerequisites').value = course.prerequisites || '';
        document.getElementById('courseLearningOutcomes').value = course.learningOutcomes || '';
        document.getElementById('courseIsActive').checked = course.isActive;
        
        modal.show();
    }

    // Submit course form (called by save button)
    async submitCourseForm() {
        const form = document.getElementById('courseForm');
        if (!form) {
            console.error('Course form not found');
            return;
        }
        
        // Create a fake event object to pass to the handler
        const fakeEvent = {
            preventDefault: () => {},
            target: form
        };
        
        await this.handleCourseFormSubmit(fakeEvent);
    }

    // Handle course form submission
    async handleCourseFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const courseId = formData.get('courseId');
        
        console.log('Form submission - courseId:', courseId);
        console.log('Form submission - courseId type:', typeof courseId);
        console.log('Form submission - courseId truthy:', !!courseId);
        
        const courseData = {
            title: formData.get('courseTitle'),
            description: formData.get('courseDescription'),
            category: formData.get('courseCategory'),
            price: parseFloat(formData.get('coursePrice')) || 0,
            duration: parseInt(formData.get('courseDuration')) || 0,
            level: formData.get('courseLevel'),
            imageUrl: formData.get('courseImageUrl') || '',
            isActive: formData.has('courseIsActive'),
            maxStudents: parseInt(formData.get('courseMaxStudents')) || 0,
            prerequisites: formData.get('coursePrerequisites') || '',
            learningOutcomes: formData.get('courseLearningOutcomes') || ''
        };

        try {
            let response;
            if (courseId) {
                // Update existing course
                console.log('Attempting to update course with ID:', courseId);
                console.log('Update URL:', `${this.apiBaseUrl}/courses/${courseId}`);
                console.log('Update data:', courseData);
                
                response = await fetch(`${this.apiBaseUrl}/courses/${courseId}`, {
                    method: 'PUT',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(courseData)
                });
            } else {
                // Create new course
                response = await fetch(`${this.apiBaseUrl}/courses`, {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(courseData)
                });
            }

            console.log(`${courseId ? 'Update' : 'Create'} course response:`, response.status);

            if (response.ok) {
                let result = null;
                // Handle 204 No Content responses (common for PUT operations)
                if (response.status !== 204) {
                    result = await response.json();
                    console.log('Course operation result:', result);
                } else {
                    console.log('Course operation completed successfully (204 No Content)');
                }
                
                this.showSuccess(`Course ${courseId ? 'updated' : 'created'} successfully!`);
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('courseModal'));
                modal.hide();
                
                // Reload courses
                await this.loadCourses();
                await this.updateCourseStats();
            } else {
                const error = await response.json();
                this.showError(error.message || `Failed to ${courseId ? 'update' : 'create'} course`);
            }
        } catch (error) {
            console.error('Error saving course:', error);
            this.showError(`Failed to ${courseId ? 'update' : 'create'} course`);
        }
    }

    // Delete course
    async deleteCourse(courseId) {
        if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
            return;
        }

        try {
            console.log('Deleting course:', courseId);

            const response = await fetch(`${this.apiBaseUrl}/courses/${courseId}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders()
            });

            console.log('Delete response status:', response.status);

            if (response.ok || response.status === 204) {
                console.log('Course deleted successfully');
                this.showSuccess('Course deleted successfully!');
                await this.loadCourses();
                await this.updateCourseStats();
            } else {
                const errorText = await response.text();
                console.error('Delete error response:', errorText);
                this.showError('Failed to delete course');
            }
        } catch (error) {
            console.error('Error deleting course:', error);
            this.showError('Failed to delete course');
        }
    }



    // Update pagination
    updatePagination() {
        const totalPages = Math.ceil(this.totalCourses / this.pageSize);
        const pagination = document.getElementById('coursesPagination');
        
        if (!pagination || totalPages <= 1) {
            if (pagination) pagination.innerHTML = '';
            return;
        }

        let paginationHtml = '';
        
        // Previous button
        paginationHtml += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="adminCourseManager.goToPage(${this.currentPage - 1})">Previous</a>
            </li>
        `;

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                paginationHtml += `
                    <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" onclick="adminCourseManager.goToPage(${i})">${i}</a>
                    </li>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                paginationHtml += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
        }

        // Next button
        paginationHtml += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="adminCourseManager.goToPage(${this.currentPage + 1})">Next</a>
            </li>
        `;

        pagination.innerHTML = paginationHtml;
    }

    // Go to page
    goToPage(page) {
        const totalPages = Math.ceil(this.totalCourses / this.pageSize);
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        this.loadCourses();
    }

    // Utility functions
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString();
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
    }

    showError(message) {
        this.showAlert(message, 'danger');
    }

    showAlert(message, type) {
        const alertHtml = `
            <div class="alert alert-${type} alert-dismissible fade show" role="alert">
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        const alertContainer = document.getElementById('alertContainer') || document.querySelector('.container-fluid');
        if (alertContainer) {
            alertContainer.insertAdjacentHTML('afterbegin', alertHtml);
            
            // Auto-dismiss after 5 seconds
            setTimeout(() => {
                const alert = alertContainer.querySelector('.alert');
                if (alert) {
                    const bsAlert = new bootstrap.Alert(alert);
                    bsAlert.close();
                }
            }, 5000);
        }
    }
}

// Initialize the admin course manager when the page loads
let adminCourseManager;
document.addEventListener('DOMContentLoaded', function() {
    adminCourseManager = new AdminCourseManager();
});

// Expose functions to global scope for HTML onclick handlers
window.adminCourseManager = null;
window.viewCourse = function(courseId) {
    if (window.adminCourseManager) {
        window.adminCourseManager.viewCourse(courseId);
    }
};
window.editCourse = function(courseId) {
    if (window.adminCourseManager) {
        window.adminCourseManager.editCourse(courseId);
    }
};
window.deleteCourse = function(courseId) {
    if (window.adminCourseManager) {
        window.adminCourseManager.deleteCourse(courseId);
    }
};
window.toggleCourseStatus = function(courseId) {
    if (window.adminCourseManager) {
        window.adminCourseManager.toggleCourseStatus(courseId);
    }
};
window.submitCourseForm = function() {
    if (window.adminCourseManager) {
        window.adminCourseManager.submitCourseForm();
    }
};

// Update the DOMContentLoaded event to set the global reference
document.addEventListener('DOMContentLoaded', function() {
    adminCourseManager = new AdminCourseManager();
    window.adminCourseManager = adminCourseManager;
});
