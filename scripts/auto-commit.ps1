[CmdletBinding()]
param(
    [int]$IntervalSeconds = 60,
    [string]$Remote = "origin",
    [string]$Branch = "main"
)

$syncScript = Join-Path $PSScriptRoot "git-sync.ps1"

Write-Host "Auto-commit aktif setiap $IntervalSeconds detik ke $Remote/$Branch."
Write-Host "Tekan Ctrl+C untuk berhenti."

while ($true) {
    try {
        & $syncScript -Remote $Remote -Branch $Branch
    }
    catch {
        Write-Host "Auto-commit gagal: $($_.Exception.Message)" -ForegroundColor Red
    }

    Start-Sleep -Seconds $IntervalSeconds
}
