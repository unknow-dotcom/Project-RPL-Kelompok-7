// Modal untuk export data
const exportModal = document.getElementById('exportModal');
const closeModal = document.getElementById('closeModal');
const exportOptions = document.querySelectorAll('.export-option');
const confirmExport = document.getElementById('confirmExport');
const exportBtn = document.getElementById('exportBtn');

let selectedExportFormat = 'csv';

// Export data
async function exportData(format) {
    const selectedYear = document.getElementById('yearFilter').value;
    const selectedMonth = document.getElementById('monthFilter').value;
    
    let url = `${API_BASE_URL}/export.php?format=${format}`;
    
    if (selectedYear && selectedMonth) {
        url += `&month=${selectedMonth}&year=${selectedYear}`;
    }
    
    if (format === 'csv') {
        // Untuk CSV, buka link langsung
        window.open(url, '_blank');
    } else if (format === 'json') {
        // Untuk JSON, download file
        try {
            const response = await fetch(url);
            const data = await response.json();
            
            // Buat blob dan download
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `kas_kelas_${new Date().toISOString().slice(0,10)}.json`;
            link.click();
        } catch (error) {
            console.error('Error exporting JSON:', error);
            alert('Gagal mengekspor data.');
        }
    }
}

// Event Listeners
exportBtn.addEventListener('click', function() {
    exportModal.style.display = 'flex';
});

closeModal.addEventListener('click', function() {
    exportModal.style.display = 'none';
});

exportOptions.forEach(option => {
    option.addEventListener('click', function() {
        // Hapus selected dari semua opsi
        exportOptions.forEach(opt => opt.classList.remove('selected'));
        
        // Tambahkan selected ke opsi yang dipilih
        this.classList.add('selected');
        selectedExportFormat = this.getAttribute('data-format');
    });
});

confirmExport.addEventListener('click', function() {
    exportModal.style.display = 'none';
    exportData(selectedExportFormat);
});

// Tutup modal jika klik di luar konten modal
window.addEventListener('click', function(e) {
    if (e.target === exportModal) {
        exportModal.style.display = 'none';
    }
});