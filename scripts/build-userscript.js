const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const cssRaw = fs.readFileSync(path.join(root, 'src', 'styles.css'), 'utf8');
const cssEscaped = cssRaw.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

const header = `// ==UserScript==
// @name         Secondhand Deal Scanner (Unofficial)
// @namespace    https://github.com/egemensaygin/secondhand-deal-scanner
// @version      ${manifest.version}
// @description  ${manifest.description}
// @author       egemensaygin
// @license      MIT
// @match        https://dolap.com/*
// @match        https://www.dolap.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  window.__SDS_USERSCRIPT = true;
  window.__SDS_VERSION = '${manifest.version}';
  document.getElementById('dp-style')?.remove();
  const styleEl = document.createElement('style');
  styleEl.id = 'dp-style';
  styleEl.textContent = \`${cssEscaped}\`;
  (document.head || document.documentElement).appendChild(styleEl);
})();
`;

const files = [
  'src/storage.js',
  'src/analyzer.js',
  'src/api.js',
  'src/qrcode.js',
  'src/ui.js',
  'content.js'
];

const body = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const outPath = path.join(distDir, 'secondhand-deal-scanner.user.js');
fs.writeFileSync(outPath, header + '\n' + body, { encoding: 'utf8' });
console.log(`Userscript olusturuldu (UTF-8, v${manifest.version}): ${outPath}`);
