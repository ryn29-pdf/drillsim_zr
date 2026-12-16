# Update Progress Coding


1. Auto-Sync Git (Pull, Commit & Push tiap 5 detik)
Set-Location D:\drillsim_zr
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1

2. Backend Rust + Simulator Core + MariaDB Home-Lab
Set-Location D:\drillsim_zr\backend
cargo run -p drillsim-backend

3. Frontend (React + Vite)
Set-Location D:\drillsim_zr\frontend
npm run dev -- --host 0.0.0.0

4. Buka Web Simulator
http://localhost:5173

## Pemisahan Backend dan Frontend

- Backend Rust sekarang berada di folder `backend/` dan bind ke `BACKEND_ADDR=0.0.0.0:3000` dari `backend/.env`.
- Frontend berada di folder `frontend/` dan memanggil backend langsung lewat `VITE_API_BASE_URL` di `frontend/.env` (contoh ada di `frontend/.env.example`). Sesuaikan nilainya dengan IP server backend yang dapat diakses siswa, misalnya `http://192.168.1.53:3000`.
- Karena frontend bisa diakses terpusat dari satu server, browser siswa terhubung langsung ke backend sehingga backend membaca IP asli siswa untuk validasi token quick access.
