# Panduan Singkat Run DrillSim-ZR (PowerShell)

Catatan: di PowerShell gunakan `cd D:\...`, bukan `cd /d D:\...`.

## 1. Backend (jendela PowerShell 1)

```powershell
cd D:\drillsim_zr\backend
cargo run -p drillsim-backend
```

Biarkan tetap terbuka.

## 2. Frontend (jendela PowerShell 2)

```powershell
cd D:\drillsim_zr\frontend
npm install
npm run dev -- --host 0.0.0.0
```

Buka browser: `http://localhost:5173`

## 3. GitHub Auto-Sync (jendela PowerShell 3, opsional)

```powershell
cd D:\drillsim_zr
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1
```

Hentikan dengan `Ctrl + C` di masing-masing jendela.

## Akun Login

- Admin: `admin` / `admin123`
- Instructor: `instructor` / `drillsim123`
- Student: Quick Access memakai token

## Env Penting

- `backend\.env`: `DATABASE_URL`, `BACKEND_ADDR=0.0.0.0:3000`
- `frontend\.env`: `VITE_API_BASE_URL=http://192.168.1.53:3000`

Jika file `.env` hilang, salin dari `.env.example` di folder masing-masing lalu sesuaikan IP.
