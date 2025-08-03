class AdminDashboard {
    constructor() {
        this.API_BASE_URL = 'http://localhost:5000/api';
        this.init();
    }

    async init() {
        console.log('🚀 AdminDashboard: Initializing...');
        
        // Wait for AuthManager to be available
        await this.waitForAuthManager();
        
        await this.checkAuthentication();
        await this.loadDashboardData();
        await this.loadRecentActivity();
        this.setupEventListeners();
    }
    
    async waitForAuthManager() {
        console.log('⏳ AdminDashboard: Waiting for AuthManager...');
        
        // Wait up to 5 seconds for AuthManager to be available
        for (let i = 0; i < 50; i++) {
            if (typeof AuthManager !== 'undefined') {
                console.log('✅ AdminDashboard: AuthManager is available');
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        console.warn('⚠️ AdminDashboard: AuthManager not available after 5 seconds, proceeding with fallback');
    }

    async checkAuthentication() {
        console.log('🔍 AdminDashboard: Checking authentication...');
        
        // First, let's see what's in localStorage
        console.log('💾 AdminDashboard: Current localStorage contents:');
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            console.log(`  ${key}: ${value}`);
        }
        
        // Use centralized AuthManager for authentication check
        if (typeof AuthManager !== 'undefined') {
            console.log('✅ AdminDashboard: AuthManager is available');
            
            const isAuthenticated = AuthManager.isAuthenticated();
            console.log('🔍 AdminDashboard: AuthManager.isAuthenticated() =', isAuthenticated);
            
            if (!isAuthenticated) {
                console.log('❌ AdminDashboard: User not authenticated, redirecting to login');
                // Add a small delay to see the logs before redirect
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1000);
                return;
            }
            
            const user = AuthManager.getCurrentUser();
            console.log('👤 AdminDashboard: Current user:', user);
            
            if (!user) {
                console.log('❌ AdminDashboard: No user data, redirecting to login');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1000);
                return;
            }
            
            if (user.type !== 'Admin' && user.role !== 'Admin') {
                console.log('❌ AdminDashboard: User is not admin (type:', user.type, ', role:', user.role, '), redirecting to courses');
                setTimeout(() => {
                    window.location.href = 'courses.html';
                }, 1000);
                return;
            }
            
            console.log('✅ AdminDashboard: Admin authentication successful for user:', user.name);
        } else {
            console.log('⚠️ AdminDashboard: AuthManager not available, using fallback');
            
            // Fallback to manual check if AuthManager not available
            const token = localStorage.getItem('authToken');
            const userRole = localStorage.getItem('userRole');
            const userType = localStorage.getItem('userType');
            const isLoggedIn = localStorage.getItem('isLoggedIn');
            const userName = localStorage.getItem('userName');
            
            console.log('⚠️ AdminDashboard: Fallback authentication check:', {
                hasToken: !!token,
                userRole,
                userType,
                isLoggedIn,
                userName
            });
            
            if (!token || isLoggedIn !== 'true' || !userName || (userRole !== 'Admin' && userType !== 'Admin')) {
                console.log('❌ AdminDashboard: Fallback auth failed, redirecting to login');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1000);
                return;
            }
            
            console.log('✅ AdminDashboard: Fallback authentication successful');
        }
    }

    async loadDashboardData() {
        try {
            const token = localStorage.getItem('authToken');
            const response = await fetch(`${this.API_BASE_URL}/dashboard/overview`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.updateDashboardStats(data);
            } else {
                console.error('Failed to load dashboard data:', response.status);
                this.showError('Failed to load dashboard statistics');
            }
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showError('Error connecting to server');
        }
    }

    updateDashboardStats(data) {
        // Update user statistics with null checks
        const totalUsersEl = document.getElementById('totalUsers');
        if (totalUsersEl) totalUsersEl.textContent = data.users?.total || 0;
        
        const activeUsersEl = document.getElementById('activeUsers');
        if (activeUsersEl) activeUsersEl.textContent = data.users?.active || 0;
        
        const newUsersThisMonthEl = document.getElementById('newUsersThisMonth');
        if (newUsersThisMonthEl) newUsersThisMonthEl.textContent = data.users?.newThisMonth || 0;

        // Update course statistics with null checks
        const totalCoursesEl = document.getElementById('totalCourses');
        if (totalCoursesEl) totalCoursesEl.textContent = data.courses?.total || 0;
        
        const activeCoursesEl = document.getElementById('activeCourses');
        if (activeCoursesEl) activeCoursesEl.textContent = data.courses?.active || 0;

        // Update enrollment statistics with null checks
        const totalEnrollmentsEl = document.getElementById('totalEnrollments');
        if (totalEnrollmentsEl) totalEnrollmentsEl.textContent = data.enrollments?.total || 0;
        
        const newEnrollmentsThisWeekEl = document.getElementById('newEnrollmentsThisWeek');
        if (newEnrollmentsThisWeekEl) newEnrollmentsThisWeekEl.textContent = data.enrollments?.newThisWeek || 0;

        // Update revenue statistics with null checks
        const totalRevenueEl = document.getElementById('totalRevenue');
        if (totalRevenueEl) totalRevenueEl.textContent = `$${(data.revenue?.total || 0).toLocaleString()}`;
        
        const revenueThisMonthEl = document.getElementById('revenueThisMonth');
        if (revenueThisMonthEl) revenueThisMonthEl.textContent = (data.revenue?.thisMonth || 0).toLocaleString();

        console.log('Dashboard stats updated successfully:', data);
    }

    async loadRecentActivity() {
        try {
            const token = localStorage.getItem('authToken');
            const response = await fetch(`${this.API_BASE_URL}/dashboard/recent-activity`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const activities = await response.json();
                this.updateRecentActivity(activities);
            } else {
                console.error('Failed to load recent activity:', response.status);
            }
        } catch (error) {
            console.error('Error loading recent activity:', error);
        }
    }

    updateRecentActivity(activities) {
        const activityContainer = document.getElementById('recentActivityFeed');
        if (!activityContainer) return;

        if (!activities || activities.length === 0) {
            activityContainer.innerHTML = '<p class="text-muted">No recent activity</p>';
            return;
        }

        const activityHTML = activities.map(activity => {
            const date = new Date(activity.date).toLocaleDateString();
            return `
                <div class="activity-item ${activity.color}">
                    <div class="d-flex align-items-center">
                        <i class="${activity.icon} me-3"></i>
                        <div class="flex-grow-1">
                            <h6 class="mb-1">${activity.title}</h6>
                            <p class="mb-0 text-muted small">${activity.description}</p>
                        </div>
                        <small class="text-muted">${date}</small>
                    </div>
                </div>
            `;
        }).join('');

        activityContainer.innerHTML = activityHTML;
    }

    setupEventListeners() {
        // Add any dashboard-specific event listeners here
        const refreshBtn = document.getElementById('refreshDashboard');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadDashboardData();
                this.loadRecentActivity();
            });
        }
    }

    showError(message) {
        // Create a simple error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger alert-dismissible fade show position-fixed';
        errorDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; max-width: 400px;';
        errorDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        document.body.appendChild(errorDiv);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }

    // Method to refresh dashboard data
    async refreshData() {
        await this.loadDashboardData();
        await this.loadRecentActivity();
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 AdminDashboard: DOM loaded, starting initialization...');
    
    // Add a small delay to ensure all scripts are loaded
    setTimeout(() => {
        console.log('🚀 AdminDashboard: Creating AdminDashboard instance...');
        window.adminDashboard = new AdminDashboard();
    }, 100);
});

// Debug function to test admin authentication
window.testAdminAuth = function() {
    console.log('🧪 Testing admin authentication...');
    
    // Clear existing data
    localStorage.clear();
    
    // Set admin authentication data
    const adminAuthData = {
        token: 'admin-token-' + Date.now(),
        user: {
            email: 'admin@eduhub.com',
            name: 'Admin User',
            userType: 'Admin'
        },
        rememberMe: false
    };
    
    if (typeof AuthManager !== 'undefined') {
        AuthManager.setAuthData(adminAuthData);
        console.log('✅ Admin auth data set via AuthManager');
    } else {
        // Fallback manual setting
        localStorage.setItem('authToken', adminAuthData.token);
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', adminAuthData.user.email);
        localStorage.setItem('userName', adminAuthData.user.name);
        localStorage.setItem('userRole', adminAuthData.user.userType);
        localStorage.setItem('userType', adminAuthData.user.userType);
        console.log('✅ Admin auth data set manually');
    }
    
    // Check authentication after setting
    setTimeout(() => {
        if (window.adminDashboard) {
            console.log('🔍 Testing authentication check...');
            window.adminDashboard.checkAuthentication();
        } else {
            console.log('⚠️ AdminDashboard instance not available');
        }
    }, 200);
    
    return adminAuthData;
};

// Expose refresh function globally
window.refreshDashboard = () => {
    if (window.adminDashboard) {
        window.adminDashboard.refreshData();
    }
};
