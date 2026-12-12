param(
    [string]$Branch = "main",
    [int]$IntervalSeconds = 10,
    [switch]$ForceReset,
    [switch]$NoBackend,
    [switch]$NoFrontend
)

$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $RepoRoot "frontend"
$BackendExe = Join-Path $RepoRoot "target\debug\drillsim-backend.exe"
$EnvFile = Join-Path $RepoRoot ".env"
$EnvExample = Join-Path $RepoRoot ".env.example"

function Write-Log {
    param(
        [string]$Message,
        [string]$Color = "Gray"
    )
    $ts = Get-Date -Format "HH:mm:ss"
    Write-Host "[$ts] $Message" -ForegroundColor $Color
}

function Initialize-ToolchainPath {
    $cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
    if (Test-Path $cargoBin) {
        $env:PATH = "$cargoBin;$env:PATH"
    }

    $winLibsRoot = Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Packages"
    if (Test-Path $winLibsRoot) {
        $mingwDir = Get-ChildItem $winLibsRoot -Directory -Filter "BrechtSanders.WinLibs*" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($mingwDir) {
            $binDir = Get-ChildItem $mingwDir.FullName -Recurse -Directory -Filter "bin" -ErrorAction SilentlyContinue |
                Where-Object { Test-Path (Join-Path $_.FullName "dlltool.exe") } |
                Select-Object -First 1
            if ($binDir) {
                $env:PATH = "$($binDir.FullName);$env:PATH"
            }
        }
    }
}

function Stop-ManagedProcess {
    param([System.Diagnostics.Process]$Proc, [string]$Label)
    if ($null -eq $Proc) { return }
    try {
        if (-not $Proc.HasExited) {
            Write-Log "Menghentikan $Label (PID $($Proc.Id))..." "DarkYellow"
            & taskkill /PID $Proc.Id /T /F 2>$null | Out-Null
            $Proc.WaitForExit(3000) | Out-Null
        }
    } catch {
        # Ignore cleanup errors when process already exited
    }
}

function Start-BackendProcess {
    if ($NoBackend) { return $null }
    if (-not (Test-Path $BackendExe)) {
        $cargoCmd = Get-Command cargo -ErrorAction SilentlyContinue
        if (-not $cargoCmd) {
            Write-Log "cargo tidak ditemukan dan binary backend belum ada. Backend dilewati (pakai -NoBackend)." "Yellow"
            return $null
        }
        Write-Log "Mem-build drillsim-backend..." "Cyan"
        Push-Location $RepoRoot
        & cargo build -p drillsim-backend
        $code = $LASTEXITCODE
        Pop-Location
        if ($code -ne 0 -or -not (Test-Path $BackendExe)) {
            Write-Log "Gagal mem-build drillsim-backend (exit $code)." "Red"
            return $null
        }
    }

    Write-Log "Menjalankan drillsim-backend di background..." "Green"
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $BackendExe
    $psi.WorkingDirectory = $RepoRoot
    $psi.UseShellExecute = $true
    return [System.Diagnostics.Process]::Start($psi)
}

function Start-FrontendProcess {
    if ($NoFrontend) { return $null }
    $nodeModules = Join-Path $FrontendDir "node_modules"
    if (-not (Test-Path $nodeModules)) {
        Write-Log "Menjalankan npm install di frontend..." "Cyan"
        Push-Location $FrontendDir
        & npm.cmd install
        $code = $LASTEXITCODE
        Pop-Location
        if ($code -ne 0) {
            Write-Log "npm install gagal (exit $code)." "Red"
            return $null
        }
    }

    Write-Log "Menjalankan Vite dev server (http://localhost:5173/)..." "Green"
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "cmd.exe"
    $psi.Arguments = "/c npm run dev"
    $psi.WorkingDirectory = $FrontendDir
    $psi.UseShellExecute = $true
    return [System.Diagnostics.Process]::Start($psi)
}

Initialize-ToolchainPath
Set-Location $RepoRoot

if (-not (Test-Path $EnvFile) -and (Test-Path $EnvExample)) {
    Copy-Item $EnvExample $EnvFile
    Write-Log "File .env dibuat dari .env.example. Pastikan DATABASE_URL di .env sudah diisi kredensial MariaDB yang benar." "Yellow"
}

$backendProc = $null
$frontendProc = $null

try {
    $backendProc = Start-BackendProcess
    $frontendProc = Start-FrontendProcess

    Write-Log "Auto-sync aktif memantau origin/$Branch setiap $IntervalSeconds detik. Tekan Ctrl+C untuk berhenti." "Cyan"

    while ($true) {
        Start-Sleep -Seconds $IntervalSeconds

        & git fetch origin $Branch --quiet
        if ($LASTEXITCODE -ne 0) {
            Write-Log "git fetch gagal, akan dicoba lagi..." "Yellow"
            continue
        }

        $localHead = (& git rev-parse HEAD).Trim()
        $remoteHead = (& git rev-parse "origin/$Branch").Trim()

        if ($localHead -eq $remoteHead) {
            continue
        }

        Write-Log "Update baru terdeteksi ($($localHead.Substring(0,7)) -> $($remoteHead.Substring(0,7))). Menarik perubahan..." "Cyan"
        $changedFiles = & git diff --name-only $localHead $remoteHead

        if ($ForceReset) {
            & git reset --hard "origin/$Branch"
        } else {
            & git pull --ff-only origin $Branch
        }

        if ($LASTEXITCODE -ne 0) {
            Write-Log "Auto-pull gagal karena ada perubahan lokal. Simpan/stash perubahan atau jalankan ulang dengan -ForceReset." "Red"
            continue
        }

        $pkgChanged = $changedFiles | Where-Object { $_ -match "^frontend/package(-lock)?\.json$" }
        $viteChanged = $changedFiles | Where-Object { $_ -eq "frontend/vite.config.ts" }
        $rustChanged = $changedFiles | Where-Object { $_ -match "^(crates/|Cargo\.(toml|lock)$)" }

        if ($pkgChanged -and -not $NoFrontend) {
            Write-Log "package.json berubah -> menjalankan npm install..." "Yellow"
            Push-Location $FrontendDir
            & npm.cmd install
            Pop-Location
        }

        if ($viteChanged -and -not $NoFrontend) {
            Stop-ManagedProcess -Proc $frontendProc -Label "Vite dev server"
            $frontendProc = Start-FrontendProcess
        }

        if ($rustChanged -and -not $NoBackend) {
            $cargoCmd = Get-Command cargo -ErrorAction SilentlyContinue
            if ($cargoCmd) {
                Stop-ManagedProcess -Proc $backendProc -Label "drillsim-backend"
                Write-Log "Kode Rust berubah -> rebuild drillsim-backend..." "Yellow"
                Push-Location $RepoRoot
                & cargo build -p drillsim-backend
                $buildCode = $LASTEXITCODE
                Pop-Location
                if ($buildCode -eq 0) {
                    $backendProc = Start-BackendProcess
                } else {
                    Write-Log "Build backend gagal (exit $buildCode). Menunggu commit perbaikan berikutnya." "Red"
                }
            } else {
                Write-Log "Kode Rust berubah, tetapi cargo belum terinstall di PC ini." "Yellow"
            }
        }

        Write-Log "Sinkronisasi selesai! Frontend Vite otomatis me-reload browser." "Green"
    }
}
finally {
    Stop-ManagedProcess -Proc $frontendProc -Label "Vite dev server"
    Stop-ManagedProcess -Proc $backendProc -Label "drillsim-backend"
    Write-Log "Auto-sync dihentikan." "Gray"
}
