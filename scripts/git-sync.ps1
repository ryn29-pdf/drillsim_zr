[CmdletBinding()]
param(
    [string]$Message,
    [switch]$NoPush,
    [string]$Remote = "origin",
    [string]$Branch = "main"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

# Pastikan folder ini benar-benar git repository.
& git rev-parse --is-inside-work-tree *> $null
if ($LASTEXITCODE -ne 0) {
    throw "Bukan git repository: $repoRoot"
}

$gitDir = (& git rev-parse --git-dir).Trim()
if ((Test-Path (Join-Path $gitDir "rebase-merge")) -or (Test-Path (Join-Path $gitDir "rebase-apply"))) {
    throw "Rebase sedang berjalan. Selesaikan atau batalkan dulu."
}
if (Test-Path (Join-Path $gitDir "MERGE_HEAD")) {
    throw "Merge sedang berjalan. Selesaikan dulu."
}

Write-Host "Pull $Remote/$Branch ..."
& git pull --rebase --autostash $Remote $Branch
if ($LASTEXITCODE -ne 0) {
    throw "Pull gagal. Selesaikan konflik manual, lalu jalankan lagi."
}

& git add -A
if ($LASTEXITCODE -ne 0) {
    throw "git add gagal."
}

$staged = & git diff --cached --name-only
if (-not $staged) {
    Write-Host "Tidak ada perubahan untuk di-commit."
    return
}

if ([string]::IsNullOrWhiteSpace($Message)) {
    $Message = "chore: auto-sync $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
}

& git commit -m $Message
if ($LASTEXITCODE -ne 0) {
    throw "Commit gagal."
}

if ($NoPush) {
    Write-Host "Commit dibuat secara lokal. Push dilewati."
    return
}

Write-Host "Push ke $Remote/$Branch ..."
& git push $Remote $Branch
if ($LASTEXITCODE -ne 0) {
    Write-Host "Push ditolak. Mencoba pull --rebase lalu push sekali lagi..."
    & git pull --rebase --autostash $Remote $Branch
    if ($LASTEXITCODE -ne 0) {
        throw "Pull ulang gagal. Selesaikan konflik manual."
    }
    & git push $Remote $Branch
    if ($LASTEXITCODE -ne 0) {
        throw "Push tetap gagal. Cek akses dan kredensial Git."
    }
}

Write-Host "Sync selesai: $Message"
