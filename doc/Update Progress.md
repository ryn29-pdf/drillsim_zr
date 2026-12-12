# Update Progress Coding

Format :

Date | Content Update | Name

13/12/2026 | Set Up Singkronisasi Coding | Riyan S

http://localhost:5173/



PS D:\drillsim_zr> if (-not $mingwBin) {
>>   Write-Host "WinLibs belum terinstall, menginstall sekarang..." -ForegroundColor Yellow
>>   winget install --source winget --id BrechtSanders.WinLibs.POSIX.MSVCRT --exact --accept-package-agreements --accept-source-agreements
>>   $mingwBin = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\BrechtSanders.WinLibs*" -Recurse -Directory -Filter "bin" -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName "dlltool.exe") } | Select-Object -First 1).FullName
>> }
PS D:\drillsim_zr>
PS D:\drillsim_zr> $env:PATH = "$env:USERPROFILE\.cargo\bin;$mingwBin;$env:PATH"
PS D:\drillsim_zr> $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
PS D:\drillsim_zr> if ($mingwBin -and ($userPath -notlike "*$mingwBin*")) {
>>   [Environment]::SetEnvironmentVariable("Path", "$userPath;$mingwBin", "User")
>> }
PS D:\drillsim_zr>
PS D:\drillsim_zr> dlltool --version | Select-Object -First 1
GNU C:\Users\IT\AppData\Local\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.MSVCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin\dlltool.exe (Binutils for MinGW-W64 x86_64, built by Brecht Sanders, r3) 2.47.20260726
PS D:\drillsim_zr> Set-Location D:\drillsim_zr
PS D:\drillsim_zr> cargo run -p drillsim-backend
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 1.11s
     Running `target\debug\drillsim-backend.exe`
2026-12-12T18:53:06.788472Z  INFO drillsim_backend: connecting to MariaDB at 192.168.110.2:3306/drillsim-zr
Error: Migrate(VersionMismatch(1))

error: process didn't exit successfully: `target\debug\drillsim-backend.exe` (exit code: 1)
PS D:\drillsim_zr>