# Panduan Menjalankan DrillSim-ZR di CMD

Struktur folder sekarang:

- `D:\drillsim_zr\backend` : backend Rust + database migration
- `D:\drillsim_zr\frontend` : frontend React + Vite

Gunakan **Command Prompt (cmd.exe)**. Buka CMD lalu ikuti langkah di bawah.

## 1. Jalankan Backend (CMD jendela pertama)

```cmd
cd /d D:\drillsim_zr\backend
cargo run -p drillsim-backend
```

Jika berhasil, akan muncul log seperti ini:

```text
INFO drillsim_backend: connecting to MariaDB at 192.168.110.2:3306/drillsim-zr
INFO drillsim_backend: MariaDB connected and migrations applied
INFO drillsim_backend: drillsim-backend listening on http://0.0.0.0:3000
```

Biarkan jendela CMD ini tetap terbuka.

Cek backend dari CMD lain:

```cmd
curl http://127.0.0.1:3000/api/health
```

Hasil yang diharapkan:

```json
{"status":"ok","database":"connected","service":"drillsim-backend"}
```

## 2. Jalankan Frontend (CMD jendela kedua)

Buka jendela CMD baru, lalu jalankan:

```cmd
cd /d D:\drillsim_zr\frontend
npm install
npm run dev -- --host 0.0.0.0
```

`npm install` cukup dijalankan sekali, atau saat dependency berubah. Jika `node_modules` sudah ada, langsung jalankan:

```cmd
cd /d D:\drillsim_zr\frontend
npm run dev -- --host 0.0.0.0
```

Biarkan jendela CMD ini tetap terbuka.

## 3. Buka Web Simulator

Dari komputer server:

```text
http://localhost:5173
```

Dari komputer siswa di jaringan yang sama, gunakan IP komputer frontend, contoh:

```text
http://192.168.1.53:5173
```

Cek IP komputer dengan perintah berikut di CMD:

```cmd
ipconfig
```

## 4. Konfigurasi Environment

File `.env` sudah disiapkan, tetapi jika hilang atau ingin membuat ulang, salin dari contoh:

**Backend** (`D:\drillsim_zr\backend\.env`):

```cmd
cd /d D:\drillsim_zr\backend
copy .env.example .env
notepad .env
```

Isi penting:

```env
DATABASE_URL=mysql://admin:toor@192.168.110.2:3306/drillsim-zr
RUST_LOG=drillsim_backend=debug,tower_http=info
BACKEND_ADDR=0.0.0.0:3000
```

**Frontend** (`D:\drillsim_zr\frontend\.env`):

```cmd
cd /d D:\drillsim_zr\frontend
copy .env.example .env
notepad .env
```

Isi penting:

```env
VITE_API_BASE_URL=http://192.168.1.53:3000
```

`VITE_API_BASE_URL` harus berisi alamat IP server backend yang bisa diakses dari browser siswa. Jika IP server backend berbeda, ganti nilainya lalu restart frontend.

## 5. Akun Login

- Admin: username `admin`, password `admin123`
- Instructor: username `instructor`, password `drillsim123`
- Student: lewat tombol Quick Access dengan token yang dibuat admin atau instructor (token hanya berlaku dari IP yang didaftarkan)

## 6. Menghentikan Program

Di setiap jendela CMD yang menjalankan backend atau frontend, tekan:

```text
Ctrl + C
```

## 7. Opsional: Auto-Sync Git (CMD jendela ketiga)

```cmd
cd /d D:\drillsim_zr
powershell -ExecutionPolicy Bypass -File scripts\auto-commit.ps1
```

Script ini melakukan pull, commit, dan push otomatis setiap 5 detik. Hentikan dengan `Ctrl + C`.

## Troubleshooting

- **`error: could not find Cargo.toml`**: pastikan sudah masuk folder backend dengan `cd /d D:\drillsim_zr\backend`, bukan di root `D:\drillsim_zr`.
- **Port 3000 atau 5173 dipakai program lain**: cari PID yang memakai port lalu hentikan.

```cmd
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

- **Frontend tidak bisa menghubungi backend**: periksa `frontend\.env`, pastikan `VITE_API_BASE_URL` sesuai IP backend dan bisa diakses dari perangkat siswa. Setelah mengubah `.env`, restart frontend.
- **Backend gagal connect ke MariaDB**: pastikan MariaDB di `192.168.110.2:3306` menyala dan `DATABASE_URL` di `backend\.env` benar.
- **Mau build frontend untuk produksi**:

```cmd
cd /d D:\drillsim_zr\frontend
npm run build
```
