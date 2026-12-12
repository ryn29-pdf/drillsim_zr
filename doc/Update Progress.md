# Update Progress Coding


1. Auto-Sync Git (Pull, Commit & Push tiap 5 detik)
Set-Location D:\drillsim_zr
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1

<<<<<<< Updated upstream
2. Backend Rust + Simulator Core + MariaDB Home-Lab
Set-Location D:\drillsim_zr
cargo run -p drillsim-backend

3. Frontend (React + Vite)
Set-Location D:\drillsim_zr\frontend
=======
2. 
>>>>>>> Stashed changes
npm run dev

4. Buka Web Simulator
http://localhost:5173