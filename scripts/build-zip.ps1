$ErrorActionPreference = "Stop"
$manifest = Get-Content "manifest.json" -Raw | ConvertFrom-Json
$version = $manifest.version
New-Item -ItemType Directory -Force -Path "dist" | Out-Null
$zipPath = "dist\secondhand-deal-scanner-v$version.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path "manifest.json", "content.js", "src", "icons" -DestinationPath $zipPath
Write-Host "Paket olusturuldu: $zipPath"
