# Update Progress Coding


1. 
Set-Location D:\drillsim_zr
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1

2. 
Set-Location D:\drillsim_zr
cargo run -p drillsim-backend

3.
Set-Location D:\drillsim_zr\frontend
npm run dev

4.
http://localhost:5173