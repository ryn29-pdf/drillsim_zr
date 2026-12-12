[CmdletBinding()]
param(
    [int]$IntervalSeconds = 60,
    [string]$Remote = "origin",
    [string]$Branch = "main"
)

$syncScript = Join-Path $PSScriptRoot "git-sync.ps1"

Write-Host "Auto-sync aktif setiap $IntervalSeconds detik."
Write-Host "Tekan Ctrl+C untuk berhenti."

while ($true) {
    try {
        & $syncScript -Remote $Remote -Branch $Branch
    }
    catch {
        Write-Host "Auto-sync gagal: $($_.Exception.Message)" -ForegroundColor Red
    }

    Start-Sleep -Seconds $IntervalSeconds
}
