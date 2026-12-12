[CmdletBinding()]
param(
    [int]$IntervalSeconds = 5,
    [string]$Remote = "origin",
    [string]$Branch = "main",
    [string]$Message,
    [switch]$NoPush,
    [switch]$Once
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

function Invoke-GitSync {
    param(
        [string]$SyncMessage,
        [switch]$SkipPush,
        [string]$TargetRemote,
        [string]$TargetBranch
    )

    & git rev-parse --is-inside-work-tree *> $null
    if ($LASTEXITCODE -ne 0) {
        throw "Bukan git repository: $RepoRoot"
    }

    $gitDir = (& git rev-parse --git-dir).Trim()
    if ((Test-Path (Join-Path $gitDir "rebase-merge")) -or (Test-Path (Join-Path $gitDir "rebase-apply"))) {
        throw "Rebase sedang berjalan. Selesaikan atau batalkan dulu."
    }
    if (Test-Path (Join-Path $gitDir "MERGE_HEAD")) {
        throw "Merge sedang berjalan. Selesaikan dulu."
    }

    Write-Host "Pull $TargetRemote/$TargetBranch ..."
    & git pull --rebase --autostash $TargetRemote $TargetBranch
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

    $commitMsg = $SyncMessage
    if ([string]::IsNullOrWhiteSpace($commitMsg)) {
        $commitMsg = "chore: auto-sync $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    }

    & git commit -m $commitMsg
    if ($LASTEXITCODE -ne 0) {
        throw "Commit gagal."
    }

    if ($SkipPush) {
        Write-Host "Commit dibuat secara lokal. Push dilewati."
        return
    }

    Write-Host "Push ke $TargetRemote/$TargetBranch ..."
    & git push $TargetRemote $TargetBranch
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Push ditolak. Mencoba pull --rebase lalu push sekali lagi..."
        & git pull --rebase --autostash $TargetRemote $TargetBranch
        if ($LASTEXITCODE -ne 0) {
            throw "Pull ulang gagal. Selesaikan konflik manual."
        }
        & git push $TargetRemote $TargetBranch
        if ($LASTEXITCODE -ne 0) {
            throw "Push tetap gagal. Cek akses dan kredensial Git."
        }
    }

    Write-Host "Sync selesai: $commitMsg"
}

if ($Once) {
    Invoke-GitSync -SyncMessage $Message -SkipPush:$NoPush -TargetRemote $Remote -TargetBranch $Branch
    return
}

Write-Host "Auto-commit aktif setiap $IntervalSeconds detik ke $Remote/$Branch."
Write-Host "Tekan Ctrl+C untuk berhenti."

while ($true) {
    try {
        Invoke-GitSync -SyncMessage $Message -SkipPush:$NoPush -TargetRemote $Remote -TargetBranch $Branch
    }
    catch {
        Write-Host "Auto-commit gagal: $($_.Exception.Message)" -ForegroundColor Red
    }

    Start-Sleep -Seconds $IntervalSeconds
}
