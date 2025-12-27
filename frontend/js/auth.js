const API_BASE_URL = 'http://localhost:3000/api';

// Cek jika sudah login
window.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('kas_token');
    
    // Jika sudah ada token dan di halaman login, redirect ke main
    if (token && window.location.pathname.includes('login.html')) {
        window.location.href = 'index.html';
    }
    
    // Jika tidak ada token dan di halaman utama, redirect ke login
    if (!token && !window.location.pathname.includes('login.html')) {
        window.location.href = 'login.html';
    }
    
    // Jika ada token, cek validitas
    if (token) {
        checkAuth();
    }
});

// Fungsi login
async function login(username, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Simpan token dan user info
            localStorage.setItem('kas_token', data.token);
            localStorage.setItem('kas_user', JSON.stringify(data.user));
            
            // Redirect ke halaman utama
            window.location.href = 'index.html';
        } else {
            throw new Error(data.error || 'Login gagal');
        }
    } catch (error) {
        alert(error.message);
        console.error('Login error:', error);
    }
}

// Fungsi logout
function logout() {
    localStorage.removeItem('kas_token');
    localStorage.removeItem('kas_user');
    window.location.href = 'login.html';
}

// Cek status auth
async function checkAuth() {
    const token = localStorage.getItem('kas_token');
    
    if (!token) {
        logout();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/check-auth`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            logout();
        }
    } catch (error) {
        console.error('Auth check error:', error);
        logout();
    }
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('kas_user');
    return userStr ? JSON.parse(userStr) : null;
}

// Get auth header untuk fetch
function getAuthHeader() {
    const token = localStorage.getItem('kas_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// Event listener untuk form login
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            if (!username || !password) {
                alert('Username dan password harus diisi');
                return;
            }
            
            login(username, password);
        });
    }
    
    // Tambahkan tombol logout di navbar jika ada
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
});

// Export fungsi untuk digunakan di file lain
window.auth = {
    login,
    logout,
    getCurrentUser,
    getAuthHeader,
    checkAuth
};