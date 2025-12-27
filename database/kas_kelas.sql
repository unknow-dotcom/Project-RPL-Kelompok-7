-- Buat database jika belum ada
CREATE DATABASE IF NOT EXISTS kas_kelas;
USE kas_kelas;

-- Buat tabel transactions
CREATE TABLE IF NOT EXISTS transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    type ENUM('pemasukan', 'pengeluaran') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    transaction_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Data dummy untuk testing (optional)
INSERT INTO transactions (type, amount, description, transaction_date) VALUES
('pemasukan', 500000, 'Iuran bulan Januari', '2024-01-10'),
('pengeluaran', 150000, 'Beli alat tulis', '2024-01-15'),
('pemasukan', 300000, 'Donasi orang tua', '2024-01-20'),
('pengeluaran', 75000, 'Snack rapat', '2024-01-25'),
('pemasukan', 200000, 'Iuran bulan Februari', '2024-02-05'),
('pengeluaran', 100000, 'Beli bunga kelas', '2024-02-10');