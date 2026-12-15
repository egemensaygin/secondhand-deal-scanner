$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$manifest = Get-Content "manifest.json" -Raw | ConvertFrom-Json
$version = $manifest.version
New-Item -ItemType Directory -Force -Path "dist" | Out-Null
$zipPath = Join-Path (Get-Location) "dist\secondhand-deal-scanner-v$version.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$root = (Get-Location).Path
$files = @("manifest.json", "content.js") +
  (Get-ChildItem -Path "src" -File -Recurse | ForEach-Object { $_.FullName.Substring($root.Length + 1) }) +
  (Get-ChildItem -Path "icons" -File -Recurse | ForEach-Object { $_.FullName.Substring($root.Length + 1) })

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($rel in $files) {
    $entryName = $rel.Replace("\", "/")
    $fullPath = Join-Path $root $rel
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $fullPath, $entryName) | Out-Null
  }
} finally {
  $zip.Dispose()
}

Write-Host "Paket olusturuldu (POSIX / ayiricili): $zipPath"
