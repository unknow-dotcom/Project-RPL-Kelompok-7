// ===== KONFIGURASI =====
const API_BASE_URL = 'http://localhost:3000/api';

// ===== AUTH FUNCTIONS =====
function getAuthHeader() {
    const token = localStorage.getItem('kas_token');
    return token ? { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    } : {};
}

function checkAuth() {
    const token = localStorage.getItem('kas_token');
    if (!token) {
        window.location.href = '/login';
        return false;
    }
    return true;
}

// ===== ELEMEN DOM =====
const transactionForm = document.getElementById('transactionForm');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const dateInput = document.getElementById('date');
const yearFilter = document.getElementById('yearFilter');
const monthFilter = document.getElementById('monthFilter');
const transactionsBody = document.getElementById('transactionsBody');
const emptyState = document.getElementById('emptyState');
const saldoAmount = document.getElementById('saldoAmount');
const pemasukanAmount = document.getElementById('pemasukanAmount');
const pengeluaranAmount = document.getElementById('pengeluaranAmount');

// ===== FUNGSI UTILITAS =====
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

// ===== FUNGSI FETCH DATA =====
async function fetchSummary() {
    try {
        if (!checkAuth()) return;
        
        const response = await fetch(`${API_BASE_URL}/summary`, {
            headers: getAuthHeader()
        });
        
        if (response.status === 401 || response.status === 403) {
            window.location.href = '/login';
            return;
        }
        
        if (!response.ok) throw new Error('Network response was not ok');
        
        const data = await response.json();
        
        saldoAmount.textContent = formatCurrency(data.saldo || 0);
        pemasukanAmount.textContent = formatCurrency(data.total_pemasukan || 0);
        pengeluaranAmount.textContent = formatCurrency(data.total_pengeluaran || 0);
    } catch (error) {
        console.error('Error fetching summary:', error);
        saldoAmount.textContent = 'Rp 0';
        pemasukanAmount.textContent = 'Rp 0';
        pengeluaranAmount.textContent = 'Rp 0';
    }
}

async function fetchTransactions(month = null, year = null) {
    try {
        if (!checkAuth()) return;
        
        let url = `${API_BASE_URL}/transactions`;
        
        if (month && year) {
            url += `?month=${month}&year=${year}`;
        }
        
        const response = await fetch(url, {
            headers: getAuthHeader()
        });
        
        if (response.status === 401 || response.status === 403) {
            window.location.href = '/login';
            return;
        }
        
        if (!response.ok) throw new Error('Network response was not ok');
        
        const transactions = await response.json();
        
        renderTransactions(transactions);
        populateYearFilter(transactions);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        renderTransactions([]);
    }
}

// ===== FUNGSI RENDER =====
function populateYearFilter(transactions) {
    yearFilter.innerHTML = '<option value="">Pilih Tahun</option>';
    
    const yearsSet = new Set();
    transactions.forEach(transaction => {
        const date = new Date(transaction.transaction_date);
        yearsSet.add(date.getFullYear());
    });
    
    const years = Array.from(yearsSet).sort((a, b) => b - a);
    years.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearFilter.appendChild(option);
    });
}

function renderTransactions(transactions) {
    transactionsBody.innerHTML = '';
    
    if (transactions.length === 0) {
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    // Sort by date (newest first)
    transactions.sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date));
    
    transactions.forEach(transaction => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${formatDate(transaction.transaction_date)}</td>
            <td>${transaction.description}</td>
            <td>
                <span class="type-badge ${transaction.type === 'pemasukan' ? 'pemasukan-badge' : 'pengeluaran-badge'}">
                    ${transaction.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
                </span>
            </td>
            <td>${formatCurrency(transaction.amount)}</td>
            <td>
                <button class="delete-btn" onclick="deleteTransaction(${transaction.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        transactionsBody.appendChild(row);
    });
}

// ===== FUNGSI CRUD =====
async function deleteTransaction(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) return;
    
    try {
        if (!checkAuth()) return;
        
        const response = await fetch(`${API_BASE_URL}/transactions/${id}`, {
            method: 'DELETE',
            headers: getAuthHeader()
        });
        
        if (response.status === 401 || response.status === 403) {
            window.location.href = '/login';
            return;
        }
        
        if (!response.ok) throw new Error('Delete failed');
        
        const result = await response.json();
        alert(result.message || 'Transaksi berhasil dihapus');
        
        // Refresh data setelah hapus
        updateData();
    } catch (error) {
        console.error('Error deleting transaction:', error);
        alert('Gagal menghapus transaksi');
    }
}

async function addTransaction(transactionData) {
    try {
        if (!checkAuth()) return false;
        
        const response = await fetch(`${API_BASE_URL}/transactions`, {
            method: 'POST',
            headers: getAuthHeader(),
            body: JSON.stringify(transactionData)
        });
        
        if (response.status === 401 || response.status === 403) {
            window.location.href = '/login';
            return false;
        }
        
        if (!response.ok) throw new Error('Add failed');
        
        const result = await response.json();
        alert(result.message || 'Transaksi berhasil ditambahkan');
        
        return true;
    } catch (error) {
        console.error('Error adding transaction:', error);
        alert('Gagal menambahkan transaksi');
        return false;
    }
}

// ===== FUNGSI UPDATE DATA =====
function updateData() {
    const selectedYear = yearFilter.value;
    const selectedMonth = monthFilter.value;
    
    if (selectedYear && selectedMonth) {
        fetchTransactions(selectedMonth, selectedYear);
    } else {
        fetchTransactions();
    }
    
    fetchSummary();
}

// ===== EVENT LISTENERS =====
if (transactionForm) {
    transactionForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const transactionType = document.querySelector('input[name="transactionType"]:checked').value;
        const amount = parseInt(amountInput.value);
        const description = descriptionInput.value;
        const date = dateInput.value;
        
        // Validasi
        if (!amount || amount <= 0) {
            alert('Masukkan jumlah yang valid.');
            return;
        }
        
        if (!description.trim()) {
            alert('Masukkan keterangan transaksi.');
            return;
        }
        
        if (!date) {
            alert('Pilih tanggal transaksi.');
            return;
        }
        
        const transactionData = {
            type: transactionType,
            amount: amount,
            description: description,
            date: date
        };
        
        const success = await addTransaction(transactionData);
        
        if (success) {
            // REFRESH DATA SETELAH BERHASIL
            updateData();
            
            // Reset form
            transactionForm.reset();
            document.querySelector('input[name="transactionType"][value="pemasukan"]').checked = true;
            
            // Scroll ke tabel
            setTimeout(() => {
                document.querySelector('.transactions-container').scrollIntoView({
                    behavior: 'smooth'
                });
            }, 300);
        }
    });
}

if (yearFilter) {
    yearFilter.addEventListener('change', updateData);
}

if (monthFilter) {
    monthFilter.addEventListener('change', updateData);
}

// ===== USER FUNCTIONS =====
function loadUserInfo() {
    const userStr = localStorage.getItem('kas_user');
    if (userStr) {
        const user = JSON.parse(userStr);
        
        // Update navbar jika ada
        const userNameEl = document.getElementById('userName');
        const userRoleEl = document.getElementById('userRole');
        
        if (userNameEl) userNameEl.textContent = user.name;
        if (userRoleEl) userRoleEl.textContent = user.role;
        
        // Update page title berdasarkan role
        document.title = `Kas Kelas - ${user.name} (${user.role})`;
    }
}

// ===== INISIALISASI =====
function init() {
    // Cek auth
    if (!checkAuth()) return;
    
    // Load user info
    loadUserInfo();
    
    // Set tanggal default ke hari ini
    const today = new Date().toISOString().split('T')[0];
    if (dateInput) dateInput.value = today;
    
    // Set filter bulan ke bulan ini
    const currentMonth = new Date().getMonth() + 1;
    if (monthFilter) monthFilter.value = currentMonth;
    
    // Load data awal
    updateData();
}

// ===== LOGOUT =====
function logout() {
    localStorage.removeItem('kas_token');
    localStorage.removeItem('kas_user');
    window.location.href = '/login';
}

// Event listener untuk logout button
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
});

// Jalankan saat halaman siap
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Export function untuk dipanggil dari HTML
window.deleteTransaction = deleteTransaction;
window.logout = logout;