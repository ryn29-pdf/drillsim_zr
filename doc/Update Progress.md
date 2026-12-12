# Update Progress Coding

Format :

Date | Content Update | Name

13/12/2026 | Set Up Singkronisasi Coding | Riyan S

http://localhost:5173/



$mingwBin = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\BrechtSanders.WinLibs*" -Recurse -Directory -Filter "bin" -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName "dlltool.exe") } | Select-Object -First 1).FullName

if (-not $mingwBin) {
  Write-Host "WinLibs belum terinstall, menginstall sekarang..." -ForegroundColor Yellow
  winget install --source winget --id BrechtSanders.WinLibs.POSIX.MSVCRT --exact --accept-package-agreements --accept-source-agreements
  $mingwBin = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\BrechtSanders.WinLibs*" -Recurse -Directory -Filter "bin" -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName "dlltool.exe") } | Select-Object -First 1).FullName
}

$env:PATH = "$env:USERPROFILE\.cargo\bin;$mingwBin;$env:PATH"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($mingwBin -and ($userPath -notlike "*$mingwBin*")) {
  [Environment]::SetEnvironmentVariable("Path", "$userPath;$mingwBin", "User")
}

dlltool --version | Select-Object -First 1
Set-Location D:\drillsim_zr
cargo run -p drillsim-backend