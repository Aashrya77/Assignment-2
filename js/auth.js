// Authentication utility functions for EduHub
class AuthManager {
    static API_BASE_URL = 'http://localhost:5000/api/auth';

    // Check if user is authenticated
    static isAuthenticated() {
        const isLoggedIn = localStorage.getItem('isLoggedIn');
        const hasToken = localStorage.getItem('authToken');
        const hasUserName = localStorage.getItem('userName');
        const userName = localStorage.getItem('userName');
        const authToken = localStorage.getItem('authToken');
        
        console.log('🔍 AuthManager.isAuthenticated - RAW VALUES:', {
            isLoggedIn_raw: isLoggedIn,
            authToken_raw: authToken ? authToken.substring(0, 15) + '...' : authToken,
            userName_raw: userName,
            userEmail: localStorage.getItem('userEmail'),
            userType: localStorage.getItem('userType'),
            userRole: localStorage.getItem('userRole')
        });
        
        // Very lenient check - just need isLoggedIn to be 'true' and some userName
        const isLoggedInValid = isLoggedIn === 'true';
        const hasValidUserName = userName && userName.trim() !== '';
        
        console.log('🔍 AuthManager.isAuthenticated - VALIDATION:', {
            isLoggedInValid,
            hasValidUserName,
            finalResult: isLoggedInValid && hasValidUserName
        });
        
        const result = isLoggedInValid && hasValidUserName;
        
        if (!result) {
            console.log('❌ Authentication failed. Issues:', {
                isLoggedIn_issue: isLoggedIn !== 'true' ? `Expected 'true', got '${isLoggedIn}'` : 'OK',
                userName_issue: !hasValidUserName ? `Expected valid name, got '${userName}'` : 'OK'
            });
            
            // Show all localStorage for debugging
            console.log('💾 Full localStorage contents:');
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                const value = localStorage.getItem(key);
                console.log(`  ${key}: ${value}`);
            }
        } else {
            console.log('✅ Authentication successful!');
        }
        
        return result;
    }

    // Get current user data
    static getCurrentUser() {
        if (!this.isAuthenticated()) {
            console.log('❌ AuthManager.getCurrentUser: User not authenticated');
            return null;
        }
        
        const user = {
            email: localStorage.getItem('userEmail'),
            name: localStorage.getItem('userName'),
            role: localStorage.getItem('userRole'),
            type: localStorage.getItem('userType'),
            token: localStorage.getItem('authToken')
        };
        
        console.log('✅ AuthManager.getCurrentUser:', user);
        return user;
    }

    // Update navbar based on authentication state
    static updateNavbar() {
        console.log('🔄 AuthManager.updateNavbar called');
        
        const authButtons = document.getElementById('authButtons');
        const userMenu = document.getElementById('userMenu');
        const welcomeMessage = document.getElementById('welcomeMessage');
        const myEnrollmentsSection = document.getElementById('myEnrollmentsSection');
        
        console.log('📍 DOM elements found:', {
            authButtons: !!authButtons,
            userMenu: !!userMenu,
            welcomeMessage: !!welcomeMessage,
            myEnrollmentsSection: !!myEnrollmentsSection
        });
        
        const user = this.getCurrentUser();
        
        if (user && user.name) {
            console.log('✅ User authenticated, showing user menu');
            
            // Hide login/register buttons
            if (authButtons) {
                authButtons.style.display = 'none';
                console.log('✅ Auth buttons hidden');
            }
            
            // Show user menu
            if (userMenu) {
                userMenu.style.display = 'flex';
                console.log('✅ User menu shown');
            }
            
            // Update welcome message
            if (welcomeMessage) {
                welcomeMessage.textContent = `Welcome, ${user.name}!`;
                console.log('✅ Welcome message updated:', user.name);
            }
            
            // Show enrollments section if it exists
            if (myEnrollmentsSection) {
                myEnrollmentsSection.style.display = 'block';
                console.log('✅ My enrollments section shown');
            }
            
            // Update any user name/email elements
            const userNameElements = document.querySelectorAll('.user-name');
            const userEmailElements = document.querySelectorAll('.user-email');
            
            userNameElements.forEach(el => {
                el.textContent = user.name;
                console.log('✅ Updated user name element');
            });
            userEmailElements.forEach(el => {
                el.textContent = user.email;
                console.log('✅ Updated user email element');
            });
            
        } else {
            console.log('❌ User not authenticated, showing login buttons');
            
            // Show login/register buttons
            if (authButtons) {
                authButtons.style.display = 'flex';
                console.log('✅ Auth buttons shown');
            }
            
            // Hide user menu
            if (userMenu) {
                userMenu.style.display = 'none';
                console.log('✅ User menu hidden');
            }
            
            // Hide enrollments section
            if (myEnrollmentsSection) {
                myEnrollmentsSection.style.display = 'none';
                console.log('✅ My enrollments section hidden');
            }
        }
        
        console.log('🏁 AuthManager.updateNavbar completed');
    }

    // Store authentication data after successful login
    static setAuthData(authData) {
        console.log('💾 AuthManager.setAuthData called with:', {
            token: authData.token ? authData.token.substring(0, 10) + '...' : 'null',
            user: authData.user,
            rememberMe: authData.rememberMe
        });
        
        // Clear any existing data first
        localStorage.removeItem('authToken');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userType');
        
        // Set new authentication data
        localStorage.setItem('authToken', authData.token);
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', authData.user.email);
        localStorage.setItem('userName', authData.user.name);
        localStorage.setItem('userRole', authData.user.userType);
        localStorage.setItem('userType', authData.user.userType);
        
        if (authData.rememberMe) {
            localStorage.setItem('rememberMe', 'true');
        }
        
        console.log('✅ Authentication data stored in localStorage');
        
        // Verify data was stored correctly
        const verification = {
            isLoggedIn: localStorage.getItem('isLoggedIn'),
            userName: localStorage.getItem('userName'),
            userEmail: localStorage.getItem('userEmail'),
            userType: localStorage.getItem('userType'),
            hasToken: !!localStorage.getItem('authToken')
        };
        console.log('🔍 Verification of stored data:', verification);
        
        // Immediately update navbar
        this.updateNavbar();
        
        // Trigger storage event for other tabs/windows
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'isLoggedIn',
            newValue: 'true',
            storageArea: localStorage
        }));
        
        console.log('✅ Storage event dispatched');
    }

    // Logout user
    static logout() {
        console.log('🚪 AuthManager.logout called');
        
        // Clear all authentication data
        localStorage.removeItem('authToken');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userType');
        localStorage.removeItem('rememberMe');
        
        console.log('✅ Authentication data cleared');
        
        // Update navbar immediately
        this.updateNavbar();
        
        // Trigger storage event for other tabs/windows
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'isLoggedIn',
            newValue: null,
            storageArea: localStorage
        }));
        
        // Redirect to login page after a brief delay
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 500);
    }

    // Validate token with backend
    static async validateToken() {
        const token = localStorage.getItem('authToken');
        if (!token) return false;

        try {
            const response = await fetch(`${this.API_BASE_URL}/validate`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();
            return result.isValid === true;
        } catch (error) {
            console.error('Token validation error:', error);
            return false;
        }
    }

    // Protect pages that require authentication
    static async requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = 'login.html';
            return false;
        }

        // Validate token with backend
        const isValid = await this.validateToken();
        if (!isValid) {
            this.logout();
            return false;
        }

        return true;
    }

    // Require admin access
    static requireAdmin() {
        if (!this.isAuthenticated() || localStorage.getItem('userType') !== 'Admin') {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }

    // Get authorization header for API calls
    static getAuthHeader() {
        const token = localStorage.getItem('authToken');
        return token ? { 'Authorization': `Bearer ${token}` } : {};
    }
}

// Auto-redirect if already logged in (for login/register pages ONLY)
function redirectIfLoggedIn() {
    // Only redirect from login/register pages, not from destination pages
    const currentPage = window.location.pathname.toLowerCase();
    const isLoginPage = currentPage.includes('login.html') || currentPage.includes('register.html') || currentPage.includes('index.html') || currentPage === '/';
    
    console.log('🔄 Checking if user should be redirected...', {
        currentPage,
        isLoginPage,
        isAuthenticated: AuthManager.isAuthenticated()
    });
    
    if (isLoginPage && AuthManager.isAuthenticated()) {
        const userType = localStorage.getItem('userType');
        console.log('✅ User authenticated on login page, redirecting...', userType);
        if (userType === 'Admin') {
            window.location.href = 'admin-dashboard.html';
        } else {
            window.location.href = 'courses.html';
        }
    } else {
        console.log('❌ No redirect needed - either not authenticated or not on login page');
    }
}

// Initialize authentication check on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 AuthManager DOM loaded, initializing...');
    
    // Debug: Show what's in localStorage immediately on page load
    console.log('💾 AuthManager: localStorage on page load:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        console.log(`  ${key}: ${value}`);
    }
    
    // Update navbar immediately on page load
    AuthManager.updateNavbar();
    
    // Check if user should be redirected (only on login/register pages)
    redirectIfLoggedIn();
    
    // Add logout functionality to logout buttons if they exist
    const logoutButtons = document.querySelectorAll('.logout-btn, [data-action="logout"], [onclick*="logout"]');
    console.log(`🔘 Found ${logoutButtons.length} logout buttons`);
    
    logoutButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('🚪 Logout button clicked');
            AuthManager.logout();
        });
    });
    
    // Listen for storage changes (when user logs in/out from another tab)
    window.addEventListener('storage', function(e) {
        if (e.key === 'isLoggedIn' || e.key === 'userName' || e.key === 'userRole') {
            console.log('🔄 Storage changed, updating navbar...', e.key, e.newValue);
            AuthManager.updateNavbar();
        }
    });
    
    console.log('✅ AuthManager initialization complete');
});

// Global functions for easy access
window.AuthManager = AuthManager;
window.logout = function() {
    AuthManager.logout();
};
window.showLogin = function() {
    window.location.href = 'login.html';
};
window.showRegister = function() {
    window.location.href = 'register.html';
};

// Function to manually refresh auth state (for debugging)
window.refreshAuthState = function() {
    console.log('🔄 Manually refreshing authentication state...');
    AuthManager.updateNavbar();
};

// Debug function to check auth state
window.checkAuthState = function() {
    console.log('🧪 Current authentication state:');
    console.log('localStorage contents:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        console.log(`  ${key}: ${value}`);
    }
    
    const user = AuthManager.getCurrentUser();
    console.log('Current user:', user);
    console.log('Is authenticated:', AuthManager.isAuthenticated());
    
    return {
        isAuthenticated: AuthManager.isAuthenticated(),
        user: user,
        localStorage: Object.fromEntries(
            Array.from({ length: localStorage.length }, (_, i) => {
                const key = localStorage.key(i);
                return [key, localStorage.getItem(key)];
            })
        )
    };
};

// Debug function to simulate successful login (for testing)
window.debugLogin = function() {
    console.log('🧪 Simulating successful login for debugging...');
    
    // Clear existing data
    localStorage.clear();
    console.log('🧹 localStorage cleared');
    
    // Set authentication data as if login was successful
    const testAuthData = {
        token: 'test-token-' + Date.now(),
        user: {
            email: 'test@example.com',
            name: 'Test User',
            userType: 'Student'
        },
        rememberMe: false
    };
    
    console.log('💾 Setting test auth data:', testAuthData);
    AuthManager.setAuthData(testAuthData);
    
    console.log('✅ Test authentication data set');
    
    // Check if authentication is working immediately
    console.log('🔍 Immediate authentication check...');
    const immediateCheck = AuthManager.isAuthenticated();
    console.log('Immediate auth result:', immediateCheck);
    
    // Check if authentication is working after delay
    setTimeout(() => {
        console.log('🔍 Checking authentication after 100ms...');
        const authState = window.checkAuthState();
        console.log('Auth state result:', authState);
        
        if (authState.isAuthenticated) {
            console.log('✅ Authentication successful!');
            // Try updating navbar
            AuthManager.updateNavbar();
        } else {
            console.log('❌ Authentication failed after setting data!');
        }
    }, 100);
    
    return testAuthData;
};

// Simple function to bypass authentication for testing
window.bypassAuth = function() {
    console.log('⚠️ BYPASSING AUTHENTICATION FOR TESTING');
    
    // Set minimal required data
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userName', 'Test User');
    localStorage.setItem('userEmail', 'test@example.com');
    localStorage.setItem('authToken', 'bypass-token');
    localStorage.setItem('userType', 'Student');
    localStorage.setItem('userRole', 'Student');
    
    console.log('✅ Bypass auth data set');
    
    // Update navbar
    AuthManager.updateNavbar();
    
    // Check result
    setTimeout(() => {
        const result = AuthManager.isAuthenticated();
        console.log('Bypass auth result:', result);
    }, 100);
};
