# Update Progress Coding

## Pemisahan Backend dan Frontend

- Backend Rust sekarang berada di folder `backend/` dan bind ke `BACKEND_ADDR=0.0.0.0:3000` dari `backend/.env`.
- Frontend berada di folder `frontend/` dan memanggil backend langsung lewat `VITE_API_BASE_URL` di `frontend/.env` (contoh ada di `frontend/.env.example`). Sesuaikan nilainya dengan IP server backend yang dapat diakses siswa, misalnya `http://192.168.1.53:3000`.
- Karena frontend bisa diakses terpusat dari satu server, browser siswa terhubung langsung ke backend sehingga backend membaca IP asli siswa untuk validasi token quick access.
