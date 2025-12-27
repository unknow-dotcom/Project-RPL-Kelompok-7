// Show error message
function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.add('show');
    setTimeout(() => errorMessage.classList.remove('show'), 3000);
}

// Handle login
function handleLogin(username, password) {
    if (username === VALID_USER.username && password === VALID_USER.password) {
        // Save session
        sessionStorage.setItem('kas_logged_in', 'true');
        sessionStorage.setItem('kas_user', username);
        
        // Save to localStorage if "Remember me" is checked
        if (rememberCheckbox.checked) {
            localStorage.setItem('kas_user', username);
            localStorage.setItem('kas_pass', password);
        } else {
            localStorage.removeItem('kas_user');
            localStorage.removeItem('kas_pass');
        }
        
        // Redirect to app
        window.location.href = 'app.html';
    } else {
        showError('Username atau password salah!');
    }
}

// Event listeners
loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!username || !password) {
        showError('Harap isi username dan password');
        return;
    }
    
    handleLogin(username, password);
});

// Clear error on input
usernameInput.addEventListener('input', () => errorMessage.classList.remove('show'));
passwordInput.addEventListener('input', () => errorMessage.classList.remove('show'));

// Initialize
checkRememberedLogin();
usernameInput.focus();