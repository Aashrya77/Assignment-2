// Admin User Management JavaScript
class AdminUserManager {
    constructor() {
        this.apiBaseUrl = 'http://localhost:5000/api';
        this.users = [];
        this.currentPage = 1;
        this.pageSize = 10;
        this.totalUsers = 0;
        this.currentFilter = '';
        this.currentSort = 'name';
        this.sortDirection = 'asc';
        
        this.init();
    }

    async init() {
        await this.loadUsers();
        this.setupEventListeners();
        this.updateUserStats();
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
        const searchInput = document.getElementById('userSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.currentFilter = e.target.value;
                this.currentPage = 1;
                this.loadUsers();
            });
        }

        // Filter buttons
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterButtons.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter || '';
                this.currentPage = 1;
                this.loadUsers();
            });
        });

        // Sort functionality
        const sortSelect = document.getElementById('sortUsers');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                const [field, direction] = e.target.value.split('-');
                this.currentSort = field;
                this.sortDirection = direction;
                this.loadUsers();
            });
        }

        // Add user button
        const addUserBtn = document.getElementById('addUserBtn');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showAddUserModal());
        }

        // Form submissions
        const userForm = document.getElementById('userForm');
        if (userForm) {
            userForm.addEventListener('submit', (e) => this.handleUserFormSubmit(e));
        }

        // Bulk operations
        const bulkActionBtn = document.getElementById('bulkActionBtn');
        if (bulkActionBtn) {
            bulkActionBtn.addEventListener('click', () => this.handleBulkAction());
        }

        // Select all checkbox
        const selectAllCheckbox = document.getElementById('selectAll');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', (e) => this.handleSelectAll(e.target.checked));
        }
    }

    // Load users from API
    async loadUsers() {
        try {
            console.log('Loading users...');
            
            let url = `${this.apiBaseUrl}/users`;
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

            console.log('Users API response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Users loaded:', data);
            
            // Handle both array response and paginated response
            if (Array.isArray(data)) {
                this.users = data;
                this.totalUsers = data.length;
            } else {
                this.users = data.users || data.data || [];
                this.totalUsers = data.total || this.users.length;
            }

            this.renderUsers();
            this.updatePagination();
            
        } catch (error) {
            console.error('Error loading users:', error);
            this.showError('Failed to load users. Please try again.');
        }
    }

    // Render users in the table
    renderUsers() {
        const tbody = document.getElementById('usersTableBody');
        if (!tbody) return;

        if (this.users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-4">
                        <i class="fas fa-users fa-3x text-muted mb-3"></i>
                        <p class="text-muted">No users found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.users.map(user => `
            <tr>
                <td>
                    <input type="checkbox" class="form-check-input user-checkbox" value="${user.id}">
                </td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-circle me-2">
                            ${user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                            <div class="fw-bold">${this.escapeHtml(user.name || 'N/A')}</div>
                            <small class="text-muted">${this.escapeHtml(user.email || 'N/A')}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="badge ${this.getUserTypeBadgeClass(user.userType)}">
                        ${this.escapeHtml(user.userType || 'Student')}
                    </span>
                </td>
                <td>
                    <span class="badge ${user.isActive ? 'bg-success' : 'bg-danger'}">
                        ${user.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>${this.formatDate(user.registrationDate)}</td>
                <td>${user.enrollmentCount || 0}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="adminUserManager.viewUser(${user.id})" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-outline-warning" onclick="adminUserManager.editUser(${user.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="adminUserManager.deleteUser(${user.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                        <button class="btn btn-outline-info" onclick="adminUserManager.toggleUserStatus(${user.id})" title="Toggle Status">
                            <i class="fas fa-toggle-${user.isActive ? 'on' : 'off'}"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        // Add event listeners for checkboxes
        const checkboxes = tbody.querySelectorAll('.user-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => this.updateBulkActionButton());
        });
    }

    // Get user type badge class
    getUserTypeBadgeClass(userType) {
        switch (userType?.toLowerCase()) {
            case 'admin': return 'bg-danger';
            case 'instructor': return 'bg-warning';
            case 'student': return 'bg-primary';
            default: return 'bg-secondary';
        }
    }

    // Update user statistics
    async updateUserStats() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/users/admin/stats`, {
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                const stats = await response.json();
                this.renderUserStats(stats);
            }
        } catch (error) {
            console.error('Error loading user stats:', error);
        }
    }

    // Render user statistics
    renderUserStats(stats) {
        const elements = {
            totalUsers: document.getElementById('totalUsers'),
            activeUsers: document.getElementById('activeUsers'),
            newUsersToday: document.getElementById('newUsersToday'),
            instructors: document.getElementById('instructors')
        };

        if (elements.totalUsers) elements.totalUsers.textContent = stats.totalUsers || this.users.length;
        if (elements.activeUsers) elements.activeUsers.textContent = stats.activeUsers || 0;
        if (elements.newUsersToday) elements.newUsersToday.textContent = stats.newUsersToday || 0;
        if (elements.instructors) elements.instructors.textContent = stats.instructors || 0;
    }

    // Show add user modal
    showAddUserModal() {
        const modal = new bootstrap.Modal(document.getElementById('userModal'));
        document.getElementById('userModalTitle').textContent = 'Add New User';
        document.getElementById('userForm').reset();
        document.getElementById('userId').value = '';
        modal.show();
    }

    // View user details
    async viewUser(userId) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                const user = await response.json();
                this.showUserDetailsModal(user);
            } else {
                this.showError('Failed to load user details');
            }
        } catch (error) {
            console.error('Error viewing user:', error);
            this.showError('Failed to load user details');
        }
    }

    // Show user details modal
    showUserDetailsModal(user) {
        const modalHtml = `
            <div class="modal fade" id="userDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">User Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <h6>Personal Information</h6>
                                    <p><strong>Name:</strong> ${this.escapeHtml(user.name)}</p>
                                    <p><strong>Email:</strong> ${this.escapeHtml(user.email)}</p>
                                    <p><strong>User Type:</strong> ${this.escapeHtml(user.userType)}</p>
                                    <p><strong>Status:</strong> ${user.isActive ? 'Active' : 'Inactive'}</p>
                                </div>
                                <div class="col-md-6">
                                    <h6>Account Information</h6>
                                    <p><strong>Registration Date:</strong> ${this.formatDate(user.registrationDate)}</p>
                                    <p><strong>Last Login:</strong> ${this.formatDate(user.lastLoginDate) || 'Never'}</p>
                                    <p><strong>Enrollments:</strong> ${user.enrollmentCount || 0}</p>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-primary" onclick="adminUserManager.editUser(${user.id})" data-bs-dismiss="modal">Edit User</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        const existingModal = document.getElementById('userDetailsModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Add new modal to body
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('userDetailsModal'));
        modal.show();
    }

    // Edit user
    async editUser(userId) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                const user = await response.json();
                this.showEditUserModal(user);
            } else {
                this.showError('Failed to load user for editing');
            }
        } catch (error) {
            console.error('Error loading user for edit:', error);
            this.showError('Failed to load user for editing');
        }
    }

    // Show edit user modal
    showEditUserModal(user) {
        const modal = new bootstrap.Modal(document.getElementById('userModal'));
        document.getElementById('userModalTitle').textContent = 'Edit User';
        
        // Populate form fields
        document.getElementById('userId').value = user.id;
        document.getElementById('userName').value = user.name || '';
        document.getElementById('userEmail').value = user.email || '';
        document.getElementById('userType').value = user.userType || 'Student';
        document.getElementById('isActive').checked = user.isActive;
        
        modal.show();
    }

    // Handle user form submission
    async handleUserFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const userId = formData.get('userId');
        const userData = {
            name: formData.get('userName'),
            email: formData.get('userEmail'),
            userType: formData.get('userType'),
            isActive: formData.has('isActive')
        };

        // Add password for new users
        if (!userId) {
            userData.password = formData.get('password');
        }

        try {
            let response;
            if (userId) {
                // Update existing user
                response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
                    method: 'PUT',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(userData)
                });
            } else {
                // Create new user
                response = await fetch(`${this.apiBaseUrl}/users`, {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(userData)
                });
            }

            console.log(`${userId ? 'Update' : 'Create'} user response:`, response.status);

            if (response.ok) {
                const result = await response.json();
                console.log('User operation result:', result);
                
                this.showSuccess(`User ${userId ? 'updated' : 'created'} successfully!`);
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
                modal.hide();
                
                // Reload users
                await this.loadUsers();
                await this.updateUserStats();
            } else {
                const error = await response.json();
                this.showError(error.message || `Failed to ${userId ? 'update' : 'create'} user`);
            }
        } catch (error) {
            console.error('Error saving user:', error);
            this.showError(`Failed to ${userId ? 'update' : 'create'} user`);
        }
    }

    // Delete user
    async deleteUser(userId) {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            return;
        }

        try {
            console.log('Deleting user:', userId);
            console.log('Auth token:', this.getAuthToken());
            console.log('API URL:', `${this.apiBaseUrl}/users/${userId}`);

            const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders()
            });

            console.log('Delete response status:', response.status);
            console.log('Delete response headers:', response.headers);

            if (response.ok || response.status === 204) {
                console.log('User deleted successfully');
                this.showSuccess('User deleted successfully!');
                await this.loadUsers();
                await this.updateUserStats();
            } else {
                const errorText = await response.text();
                console.error('Delete error response:', errorText);
                this.showError('Failed to delete user');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            this.showError('Failed to delete user');
        }
    }

    // Toggle user status
    async toggleUserStatus(userId) {
        try {
            const user = this.users.find(u => u.id === userId);
            if (!user) return;

            const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
                method: 'PUT',
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    ...user,
                    isActive: !user.isActive
                })
            });

            if (response.ok) {
                this.showSuccess(`User ${!user.isActive ? 'activated' : 'deactivated'} successfully!`);
                await this.loadUsers();
                await this.updateUserStats();
            } else {
                this.showError('Failed to update user status');
            }
        } catch (error) {
            console.error('Error toggling user status:', error);
            this.showError('Failed to update user status');
        }
    }

    // Handle select all
    handleSelectAll(checked) {
        const checkboxes = document.querySelectorAll('.user-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = checked;
        });
        this.updateBulkActionButton();
    }

    // Update bulk action button
    updateBulkActionButton() {
        const selectedCheckboxes = document.querySelectorAll('.user-checkbox:checked');
        const bulkActionBtn = document.getElementById('bulkActionBtn');
        const bulkActionSelect = document.getElementById('bulkAction');
        
        if (bulkActionBtn && bulkActionSelect) {
            if (selectedCheckboxes.length > 0) {
                bulkActionBtn.disabled = false;
                bulkActionSelect.disabled = false;
            } else {
                bulkActionBtn.disabled = true;
                bulkActionSelect.disabled = true;
            }
        }
    }

    // Handle bulk action
    async handleBulkAction() {
        const selectedCheckboxes = document.querySelectorAll('.user-checkbox:checked');
        const bulkAction = document.getElementById('bulkAction').value;
        
        if (selectedCheckboxes.length === 0) {
            this.showError('Please select users to perform bulk action');
            return;
        }

        if (!bulkAction) {
            this.showError('Please select an action');
            return;
        }

        const userIds = Array.from(selectedCheckboxes).map(cb => parseInt(cb.value));
        
        if (!confirm(`Are you sure you want to ${bulkAction} ${userIds.length} user(s)?`)) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/users/admin/bulk-operation`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    userIds: userIds,
                    operation: bulkAction
                })
            });

            if (response.ok) {
                this.showSuccess(`Bulk ${bulkAction} completed successfully!`);
                await this.loadUsers();
                await this.updateUserStats();
                
                // Clear selections
                document.getElementById('selectAll').checked = false;
                this.updateBulkActionButton();
            } else {
                this.showError(`Failed to perform bulk ${bulkAction}`);
            }
        } catch (error) {
            console.error('Error performing bulk action:', error);
            this.showError(`Failed to perform bulk ${bulkAction}`);
        }
    }

    // Update pagination
    updatePagination() {
        const totalPages = Math.ceil(this.totalUsers / this.pageSize);
        const pagination = document.getElementById('usersPagination');
        
        if (!pagination || totalPages <= 1) {
            if (pagination) pagination.innerHTML = '';
            return;
        }

        let paginationHtml = '';
        
        // Previous button
        paginationHtml += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="adminUserManager.goToPage(${this.currentPage - 1})">Previous</a>
            </li>
        `;

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                paginationHtml += `
                    <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" onclick="adminUserManager.goToPage(${i})">${i}</a>
                    </li>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                paginationHtml += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
        }

        // Next button
        paginationHtml += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="adminUserManager.goToPage(${this.currentPage + 1})">Next</a>
            </li>
        `;

        pagination.innerHTML = paginationHtml;
    }

    // Go to page
    goToPage(page) {
        const totalPages = Math.ceil(this.totalUsers / this.pageSize);
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        this.loadUsers();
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

// Initialize the admin user manager when the page loads
let adminUserManager;
document.addEventListener('DOMContentLoaded', function() {
    adminUserManager = new AdminUserManager();
});
