$ErrorActionPreference = "Stop"
$manifest = Get-Content "manifest.json" -Raw | ConvertFrom-Json
$version = $manifest.version

New-Item -ItemType Directory -Force -Path "dist" | Out-Null
$outPath = "dist\secondhand-deal-scanner.user.js"

$css = (Get-Content "src\styles.css" -Raw -Encoding UTF8).Replace('`', '\`').Replace('${', '\${')

$header = @"
// ==UserScript==
// @name         Secondhand Deal Scanner (Unofficial)
// @namespace    https://github.com/egemensaygin/secondhand-deal-scanner
// @version      $version
// @description  $($manifest.description)
// @author       egemensaygin
// @license      MIT
// @match        https://dolap.com/*
// @match        https://www.dolap.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  const styleEl = document.createElement('style');
  styleEl.id = 'dp-style';
  styleEl.textContent = ``$css``;
  document.head.appendChild(styleEl);
})();

"@

$parts = @(
  $header,
  (Get-Content "src\storage.js" -Raw -Encoding UTF8),
  (Get-Content "src\analyzer.js" -Raw -Encoding UTF8),
  (Get-Content "src\api.js" -Raw -Encoding UTF8),
  (Get-Content "src\qrcode.js" -Raw -Encoding UTF8),
  (Get-Content "src\ui.js" -Raw -Encoding UTF8),
  (Get-Content "content.js" -Raw -Encoding UTF8)
)

Set-Content -Path $outPath -Value ($parts -join "`n") -Encoding UTF8
Write-Host "Userscript olusturuldu: $outPath"
