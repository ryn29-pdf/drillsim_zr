# Update Progress Coding

Format :

Date | Content Update | Name

git config --global user.name "bukanbinatang"
git config --global user.email "bukanbinat4ng@gmail.com"

git clone https://github.com/ryn29-pdf/drillsim_zr.git
cd drillsim_zr

Copy-Item .env.example .env

git pull --rebase --autostash origin main

git clone https://github.com/ryn29-pdf/drillsim_zr.git D:\drillsim_zr
Set-Location D:\drillsim_zr
git status


Copy-Item .env.example .env
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1 -Once
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1