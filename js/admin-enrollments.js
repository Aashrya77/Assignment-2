class AdminEnrollmentManager {
    constructor() {
        this.apiBaseUrl = 'http://localhost:5000/api';
        this.enrollments = [];
        this.users = [];
        this.courses = [];
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.currentFilter = '';
        this.currentSort = 'enrollmentDate';
        this.sortDirection = 'desc';
        
        this.init();
    }

    async init() {
        await this.loadAdminNavbar();
        this.setupEventListeners();
        await this.loadEnrollments();
        await this.loadUsers();
        await this.loadCourses();
        await this.updateEnrollmentStats();
    }

    async loadAdminNavbar() {
        try {
            const response = await fetch('/components/admin-navbar.html');
            const navbarHtml = await response.text();
            document.getElementById('admin-navbar-container').innerHTML = navbarHtml;
        } catch (error) {
            console.error('Error loading admin navbar:', error);
        }
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchEnrollments');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.currentFilter = e.target.value.toLowerCase();
                this.renderEnrollments();
            });
        }

        // Sort functionality
        const sortSelect = document.getElementById('sortEnrollments');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                const [field, direction] = e.target.value.split('-');
                this.currentSort = field;
                this.sortDirection = direction;
                this.loadEnrollments();
            });
        }

        // Add enrollment button
        const addEnrollmentBtn = document.getElementById('addEnrollmentBtn');
        if (addEnrollmentBtn) {
            addEnrollmentBtn.addEventListener('click', () => this.showEnrollmentModal());
        }

        // Modal form submission
        const enrollmentForm = document.getElementById('enrollmentForm');
        if (enrollmentForm) {
            enrollmentForm.addEventListener('submit', (e) => this.handleEnrollmentFormSubmit(e));
        }

        // Pagination
        this.setupPagination();
    }

    setupPagination() {
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    this.renderEnrollments();
                }
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                const totalPages = Math.ceil(this.enrollments.length / this.itemsPerPage);
                if (this.currentPage < totalPages) {
                    this.currentPage++;
                    this.renderEnrollments();
                }
            });
        }
    }

    // Load enrollments from API
    async loadEnrollments() {
        try {
            console.log('Loading enrollments...');
            const response = await fetch(`${this.apiBaseUrl}/enrollments`, {
                headers: this.getAuthHeaders()
            });
            
            console.log('Enrollments API response status:', response.status);
            
            if (response.ok) {
                this.enrollments = await response.json();
                console.log('Enrollments loaded:', this.enrollments);
                this.renderEnrollments();
                this.updatePagination();
            } else {
                this.showError('Failed to load enrollments');
            }
        } catch (error) {
            console.error('Error loading enrollments:', error);
            this.showError('Failed to load enrollments');
        }
    }

    // Load users for dropdown
    async loadUsers() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/users`, {
                headers: this.getAuthHeaders()
            });
            
            if (response.ok) {
                this.users = await response.json();
                this.populateUserDropdown();
            }
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }

    // Load courses for dropdown
    async loadCourses() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/courses`, {
                headers: this.getAuthHeaders()
            });
            
            if (response.ok) {
                this.courses = await response.json();
                this.populateCourseDropdown();
            }
        } catch (error) {
            console.error('Error loading courses:', error);
        }
    }

    // Populate user dropdown in modal
    populateUserDropdown() {
        const userSelect = document.getElementById('enrollmentUserId');
        if (userSelect && this.users.length > 0) {
            userSelect.innerHTML = '<option value="">Select User</option>' +
                this.users.map(user => `<option value="${user.id}">${this.escapeHtml(user.name)} (${this.escapeHtml(user.email)})</option>`).join('');
        }
    }

    // Populate course dropdown in modal
    populateCourseDropdown() {
        const courseSelect = document.getElementById('enrollmentCourseId');
        if (courseSelect && this.courses.length > 0) {
            courseSelect.innerHTML = '<option value="">Select Course</option>' +
                this.courses.map(course => `<option value="${course.id}">${this.escapeHtml(course.title)} - $${course.price}</option>`).join('');
        }
    }

    // Render enrollments in table
    renderEnrollments() {
        const tbody = document.getElementById('enrollmentsTableBody');
        if (!tbody) return;

        let filteredEnrollments = this.enrollments;
        
        // Apply search filter
        if (this.currentFilter) {
            filteredEnrollments = this.enrollments.filter(enrollment =>
                enrollment.userName.toLowerCase().includes(this.currentFilter) ||
                enrollment.userEmail.toLowerCase().includes(this.currentFilter) ||
                enrollment.courseTitle.toLowerCase().includes(this.currentFilter) ||
                enrollment.status.toLowerCase().includes(this.currentFilter)
            );
        }

        if (filteredEnrollments.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-4">
                        <i class="fas fa-graduation-cap fa-3x text-muted mb-3"></i>
                        <p class="text-muted">No enrollments found</p>
                    </td>
                </tr>
            `;
            return;
        }

        // Apply pagination
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedEnrollments = filteredEnrollments.slice(startIndex, endIndex);

        tbody.innerHTML = paginatedEnrollments.map(enrollment => `
            <tr>
                <td>
                    <input type="checkbox" class="form-check-input enrollment-checkbox" value="${enrollment.id}">
                </td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-circle me-2">${this.getInitials(enrollment.userName)}</div>
                        <div>
                            <div class="fw-bold">${this.escapeHtml(enrollment.userName)}</div>
                            <small class="text-muted">${this.escapeHtml(enrollment.userEmail)}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <div>
                        <div class="fw-bold">${this.escapeHtml(enrollment.courseTitle)}</div>
                        <small class="text-muted">${this.escapeHtml(enrollment.courseCategory)}</small>
                    </div>
                </td>
                <td>${this.formatDate(enrollment.enrollmentDate)}</td>
                <td>
                    <span class="badge bg-${this.getStatusColor(enrollment.status)}">${enrollment.status}</span>
                </td>
                <td>
                    <div class="progress" style="height: 20px;">
                        <div class="progress-bar" role="progressbar" style="width: ${enrollment.progress}%">
                            ${enrollment.progress}%
                        </div>
                    </div>
                </td>
                <td>${enrollment.completionDate ? this.formatDate(enrollment.completionDate) : '-'}</td>
                <td>
                    <div class="btn-group" role="group">
                        <button class="btn btn-outline-primary btn-sm" onclick="adminEnrollmentManager.editEnrollment(${enrollment.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger btn-sm" onclick="adminEnrollmentManager.deleteEnrollment(${enrollment.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Show enrollment modal for create/edit
    showEnrollmentModal(enrollment = null) {
        const modal = document.getElementById('enrollmentModal');
        const modalTitle = document.getElementById('enrollmentModalTitle');
        const form = document.getElementById('enrollmentForm');
        
        if (enrollment) {
            modalTitle.textContent = 'Edit Enrollment';
            this.populateEnrollmentForm(enrollment);
        } else {
            modalTitle.textContent = 'Add New Enrollment';
            form.reset();
        }
        
        const bootstrapModal = new bootstrap.Modal(modal);
        bootstrapModal.show();
    }

    // Populate form with enrollment data for editing
    populateEnrollmentForm(enrollment) {
        document.getElementById('enrollmentId').value = enrollment.id;
        document.getElementById('enrollmentUserId').value = enrollment.userId;
        document.getElementById('enrollmentCourseId').value = enrollment.courseId;
        document.getElementById('enrollmentStatus').value = enrollment.status;
        document.getElementById('enrollmentProgress').value = enrollment.progress;
    }

    // Handle form submission
    async handleEnrollmentFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const enrollmentId = formData.get('enrollmentId');
        
        const enrollmentData = {
            userId: parseInt(formData.get('enrollmentUserId')),
            courseId: parseInt(formData.get('enrollmentCourseId')),
            status: formData.get('enrollmentStatus'),
            progress: parseInt(formData.get('enrollmentProgress')) || 0
        };

        try {
            let response;
            if (enrollmentId) {
                // Update existing enrollment
                response = await fetch(`${this.apiBaseUrl}/enrollments/admin/${enrollmentId}`, {
                    method: 'PUT',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(enrollmentData)
                });
            } else {
                // Create new enrollment
                response = await fetch(`${this.apiBaseUrl}/enrollments`, {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(enrollmentData)
                });
            }

            console.log('Enrollment save response status:', response.status);

            if (response.ok || response.status === 204) {
                this.showSuccess(enrollmentId ? 'Enrollment updated successfully!' : 'Enrollment created successfully!');
                const modal = bootstrap.Modal.getInstance(document.getElementById('enrollmentModal'));
                modal.hide();
                await this.loadEnrollments();
                await this.updateEnrollmentStats();
            } else {
                const errorText = await response.text();
                console.error('Save error response:', errorText);
                this.showError('Failed to save enrollment');
            }
        } catch (error) {
            console.error('Error saving enrollment:', error);
            this.showError('Failed to save enrollment');
        }
    }

    // Edit enrollment
    async editEnrollment(enrollmentId) {
        const enrollment = this.enrollments.find(e => e.id === enrollmentId);
        if (enrollment) {
            this.showEnrollmentModal(enrollment);
        }
    }

    // Delete enrollment
    async deleteEnrollment(enrollmentId) {
        if (!confirm('Are you sure you want to delete this enrollment? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/enrollments/admin/${enrollmentId}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders()
            });

            console.log('Delete response status:', response.status);

            if (response.ok || response.status === 204) {
                console.log('Enrollment deleted successfully');
                this.showSuccess('Enrollment deleted successfully!');
                await this.loadEnrollments();
                await this.updateEnrollmentStats();
            } else {
                const errorText = await response.text();
                console.error('Delete error response:', errorText);
                this.showError('Failed to delete enrollment');
            }
        } catch (error) {
            console.error('Error deleting enrollment:', error);
            this.showError('Failed to delete enrollment');
        }
    }

    // Update enrollment statistics
    async updateEnrollmentStats() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/enrollments/stats`, {
                headers: this.getAuthHeaders()
            });
            
            if (response.ok) {
                const stats = await response.json();
                this.displayStats(stats);
            }
        } catch (error) {
            console.error('Error loading enrollment stats:', error);
        }
    }

    // Display statistics
    displayStats(stats) {
        const elements = {
            'totalEnrollments': stats.totalEnrollments,
            'activeEnrollments': stats.activeEnrollments,
            'completedEnrollments': stats.completedEnrollments,
            'averageProgress': `${stats.averageProgress}%`
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }

    // Update pagination
    updatePagination() {
        const totalPages = Math.ceil(this.enrollments.length / this.itemsPerPage);
        const pageInfo = document.getElementById('pageInfo');
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        
        if (pageInfo) {
            pageInfo.textContent = `Page ${this.currentPage} of ${totalPages}`;
        }
        
        if (prevBtn) {
            prevBtn.disabled = this.currentPage === 1;
        }
        
        if (nextBtn) {
            nextBtn.disabled = this.currentPage === totalPages;
        }
    }

    // Helper methods
    getAuthHeaders() {
        const token = localStorage.getItem('token');
        return {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : ''
        };
    }

    getStatusColor(status) {
        const colors = {
            'Active': 'success',
            'Completed': 'primary',
            'Dropped': 'danger',
            'Suspended': 'warning'
        };
        return colors[status] || 'secondary';
    }

    getInitials(name) {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showSuccess(message) {
        // You can implement a toast notification system here
        alert(message);
    }

    showError(message) {
        // You can implement a toast notification system here
        alert(message);
    }
}

// Global function to submit enrollment form (for save button outside form)
function submitEnrollmentForm() {
    const form = document.getElementById('enrollmentForm');
    if (form) {
        const event = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(event);
    }
}

// Initialize the enrollment manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.adminEnrollmentManager = new AdminEnrollmentManager();
});

// Expose functions to global scope for HTML onclick handlers
window.editEnrollment = (id) => window.adminEnrollmentManager.editEnrollment(id);
window.deleteEnrollment = (id) => window.adminEnrollmentManager.deleteEnrollment(id);
window.submitEnrollmentForm = submitEnrollmentForm;
