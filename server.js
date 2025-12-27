const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = express();
const path = require('path');

// ===== MIDDLEWARE =====
app.use(express.json());
app.use(express.static('frontend'));

// CORS
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
});

// ===== DATABASE =====
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'kas_kelas'
});

db.connect(err => {
    if (err) {
        console.log('❌ Database error:', err.message);
    } else {
        console.log('✅ Database connected');
    }
});

// ===== AUTHENTICATION =====
const SECRET_KEY = 'kas-kelas-secret-key-2024';

// Middleware untuk proteksi route
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Silakan login terlebih dahulu' });
    }
    
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Token tidak valid' });
        }
        req.user = user;
        next();
    });
};

// ===== AUTH ROUTES =====

// Login dengan bcrypt
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password diperlukan' });
    }
    
    // Cari user di database
    db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
        if (err) {
            console.error('❌ Login database error:', err);
            return res.status(500).json({ error: 'Server error' });
        }
        
        if (results.length === 0) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }
        
        const user = results[0];
        
        // Compare password dengan bcrypt
        try {
            const isPasswordValid = await bcrypt.compare(password, user.password);
            
            if (!isPasswordValid) {
                return res.status(401).json({ error: 'Username atau password salah' });
            }
            
            // Buat JWT token
            const token = jwt.sign(
                {
                    id: user.id,
                    username: user.username,
                    name: user.full_name,
                    role: user.role
                },
                SECRET_KEY,
                { expiresIn: '24h' }
            );
            
            res.json({
                success: true,
                message: 'Login berhasil',
                token: token,
                user: {
                    id: user.id,
                    username: user.username,
                    name: user.full_name,
                    role: user.role
                }
            });
            
        } catch (bcryptErr) {
            console.error('❌ Bcrypt error:', bcryptErr);
            res.status(500).json({ error: 'Server error' });
        }
    });
});

// Cek auth status
app.get('/api/check-auth', authenticateToken, (req, res) => {
    res.json({
        authenticated: true,
        user: req.user
    });
});

// ===== PROTECTED API ROUTES =====

// GET semua transaksi
app.get('/api/transactions', authenticateToken, (req, res) => {
    db.query('SELECT * FROM transactions ORDER BY transaction_date DESC', (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(results);
        }
    });
});

// GET summary
app.get('/api/summary', authenticateToken, (req, res) => {
    db.query(`
        SELECT 
            COALESCE(SUM(CASE WHEN type = 'pemasukan' THEN amount ELSE 0 END), 0) as total_pemasukan,
            COALESCE(SUM(CASE WHEN type = 'pengeluaran' THEN amount ELSE 0 END), 0) as total_pengeluaran,
            COALESCE(SUM(CASE WHEN type = 'pemasukan' THEN amount ELSE -amount END), 0) as saldo
        FROM transactions
    `, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(results[0]);
        }
    });
});

// POST transaksi baru
app.post('/api/transactions', authenticateToken, (req, res) => {
    const { type, amount, description, date } = req.body;
    
    db.query(
        'INSERT INTO transactions (type, amount, description, transaction_date) VALUES (?, ?, ?, ?)',
        [type, amount, description, date],
        (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ 
                    success: true, 
                    message: 'Transaksi berhasil ditambahkan',
                    id: result.insertId 
                });
            }
        }
    );
});

// DELETE transaksi
app.delete('/api/transactions/:id', authenticateToken, (req, res) => {
    const id = req.params.id;
    
    db.query('DELETE FROM transactions WHERE id = ?', [id], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ success: true, message: 'Transaksi dihapus' });
        }
    });
});

// Export data (protected)
app.get('/api/export', authenticateToken, (req, res) => {
    const { format } = req.query;
    
    db.query('SELECT * FROM transactions ORDER BY transaction_date DESC', (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            if (format === 'csv') {
                let csv = 'Tanggal,Keterangan,Jenis,Jumlah (Rp)\n';
                results.forEach(t => {
                    csv += `"${new Date(t.transaction_date).toLocaleDateString('id-ID')}","${t.description}","${t.type}","${t.amount}"\n`;
                });
                
                res.header('Content-Type', 'text/csv');
                res.header('Content-Disposition', 'attachment; filename="kas_kelas.csv"');
                res.send(csv);
            } else {
                res.json(results);
            }
        }
    });
});

// ===== FRONTEND ROUTES =====

// Halaman login
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'login.html'));
});

// Halaman utama (hanya jika login)
app.get('/', authenticateToken, (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Serve file static lainnya
app.get('/css/:file', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'css', req.params.file));
});

app.get('/js/:file', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'js', req.params.file));
});

// ===== START SERVER =====
const PORT = 3000;
app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 KAS KELAS - SERVER WITH BCRYPT AUTH');
    console.log('='.repeat(60));
    console.log(`🔐 Login Page: http://localhost:${PORT}/login`);
    console.log(`📱 Main App:  http://localhost:${PORT}/`);
    console.log('='.repeat(60));
    console.log('👥 Available Users (password: admin123):');
    console.log('   👑 admin      - Full access');
    console.log('   📚 guru       - Teacher access');
    console.log('   💰 bendahara  - Treasurer access');
    console.log('='.repeat(60));
    console.log('💾 Transactions table: Active');
    console.log('🔐 Authentication:   Bcrypt + JWT');
    console.log('⏰ Token expires:    24 hours');
    console.log('='.repeat(60));
});