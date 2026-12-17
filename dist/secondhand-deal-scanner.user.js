// ==UserScript==
// @name         Secondhand Deal Scanner (Unofficial)
// @namespace    https://github.com/egemensaygin/secondhand-deal-scanner
// @version      1.9.0
// @description  Unofficial browser extension for advanced deal, discount, and listing filtering on secondhand marketplaces.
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
  window.__SDS_VERSION = '1.9.0';
  document.getElementById('dp-style')?.remove();
  const styleEl = document.createElement('style');
  styleEl.id = 'dp-style';
  styleEl.textContent = `#dp-fab {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483640;
  background: #111827; color: #ffffff; border: 1px solid rgba(255,255,255,.14); border-radius: 999px;
  padding: 11px 18px; font: 600 13px/1 -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  letter-spacing: -0.01em;
  box-shadow: 0 10px 28px rgba(0,0,0,.22); cursor: pointer;
  display: inline-flex; align-items: center; gap: 8px; transition: transform .15s ease, background .15s ease;
}
#dp-fab:hover { background: #000000; transform: translateY(-1px); }
#dp-fab svg { width: 15px; height: 15px; flex-shrink: 0; }
.dp-fab-dot {
  width: 7px; height: 7px; border-radius: 999px; background: #ef4444; display: inline-block; margin-left: 2px;
}

#dp-root {
  position: fixed; inset: 0; z-index: 2147483645; background: #fafafa; color: #111827;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  display: none; flex-direction: column; overflow: hidden;
  overscroll-behavior: contain;
  -webkit-font-smoothing: antialiased;
}
#dp-root.open { display: flex; }
#dp-root * { box-sizing: border-box; }

.dp-ico {
  width: 14px; height: 14px; stroke: currentColor; stroke-width: 1.65;
  fill: none; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; vertical-align: -2px;
}
.dp-ico-sm { width: 12.5px; height: 12.5px; stroke-width: 1.6; vertical-align: -1.5px; }
.dp-ico-fill { fill: currentColor; }

.dp-topbar {
  background: #ffffff; border-bottom: 1px solid #e5e7eb; padding: 10px 18px;
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.dp-brand {
  font-weight: 700; font-size: 16px; color: #111827; letter-spacing: -0.03em;
  margin-right: 6px; display: inline-flex; align-items: center; gap: 6px;
}
.dp-brand span {
  font-size: 10.5px; font-weight: 500; background: #f3f4f6; color: #6b7280;
  border: 1px solid #e5e7eb; padding: 2px 7px; border-radius: 999px; letter-spacing: 0;
  font-variant-numeric: tabular-nums;
}

.dp-input, .dp-select {
  border: 1px solid #e5e7eb; border-radius: 8px; padding: 7px 11px; font-size: 13px;
  background: #ffffff; color: #111827; outline: none; transition: border-color .15s;
}
.dp-input::placeholder { color: #9ca3af; }
.dp-input:focus, .dp-select:focus { border-color: #111827; }
.dp-search { flex: 1; min-width: 220px; }

.dp-btn {
  border: 1px solid #e5e7eb; background: #ffffff; color: #111827; border-radius: 8px;
  padding: 7px 12px; font-size: 12.5px; font-weight: 500; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  transition: background .14s, border-color .14s, color .14s; white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.dp-btn:hover { background: #f3f4f6; border-color: #d1d5db; }
.dp-btn:disabled { opacity: .42; cursor: not-allowed; }
.dp-btn-primary { background: #111827; border-color: #111827; color: #ffffff; }
.dp-btn-primary:hover { background: #000000; border-color: #000000; }
.dp-btn-warn { background: #ffffff; border-color: #d1d5db; color: #111827; }
.dp-btn-warn:hover { background: #f3f4f6; border-color: #9ca3af; }
.dp-btn-danger { background: #ffffff; border-color: #fca5a5; color: #b91c1c; }
.dp-btn-danger:hover { background: #fef2f2; border-color: #ef4444; }
.dp-btn-active, .dp-favs-active {
  background: #111827 !important; border-color: #111827 !important; color: #ffffff !important;
}
.dp-favs-btn { border-color: #e5e7eb; background: #ffffff; color: #111827; }
.dp-update-btn {
  background: #111827; border-color: #111827; color: #ffffff;
  font-size: 11.5px; padding: 5px 10px; border-radius: 999px;
}
.dp-update-btn:hover { background: #000000; }

.dp-body { display: flex; flex: 1; min-height: 0; overflow: hidden; }
.dp-sidebar {
  width: 268px; flex-shrink: 0; background: #ffffff; border-right: 1px solid #e5e7eb;
  padding: 16px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 16px;
}
.dp-sec-title {
  font-size: 10.5px; font-weight: 600; text-transform: uppercase;
  letter-spacing: .07em; color: #6b7280; margin-bottom: 7px;
}
.dp-row { display: flex; gap: 6px; }
.dp-row > * { flex: 1; min-width: 0; }
.dp-check {
  display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #374151;
  padding: 3.5px 0; cursor: pointer; user-select: none;
}
.dp-check:hover { color: #111827; }
.dp-check input { accent-color: #111827; width: 14px; height: 14px; cursor: pointer; margin: 0; }

.dp-main { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow: hidden; position: relative; }
.dp-statusbar {
  background: #ffffff; border-bottom: 1px solid #e5e7eb; padding: 7px 18px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  font-size: 12px; color: #6b7280; font-variant-numeric: tabular-nums;
}
.dp-stats { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.dp-stat-item { color: #6b7280; white-space: nowrap; }
.dp-stat-item b { color: #111827; font-weight: 600; }
.dp-stat-sep { color: #d1d5db; user-select: none; }
.dp-pill {
  background: #f3f4f6; border: 1px solid #e5e7eb; padding: 2px 8px;
  border-radius: 6px; font-size: 11.5px; font-weight: 500; color: #374151;
}
.dp-pill-dark { background: #111827; border-color: #111827; color: #ffffff; }

.dp-grid-wrap { flex: 1; overflow-y: auto; padding: 18px; overscroll-behavior: contain; }
.dp-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 16px;
}

/* Editorial Product Card */
.dp-card {
  background: #ffffff; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;
  display: flex; flex-direction: column; transition: border-color .16s ease, box-shadow .16s ease;
  position: relative;
}
.dp-card:hover { border-color: #9ca3af; box-shadow: 0 8px 20px rgba(0,0,0,.05); }
.dp-thumb { position: relative; aspect-ratio: 4/5; background: #f3f4f6; cursor: pointer; overflow: hidden; }
.dp-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .25s ease; }
.dp-card:hover .dp-thumb img { transform: scale(1.015); }

.dp-badges-tl {
  position: absolute; top: 8px; left: 8px; display: flex; flex-direction: column;
  gap: 4px; pointer-events: none; max-width: calc(100% - 48px);
}
.dp-badge {
  font-size: 10.5px; font-weight: 600; letter-spacing: -0.01em; padding: 3px 7px; border-radius: 5px;
  width: fit-content; font-variant-numeric: tabular-nums; line-height: 1.2;
}
.dp-b-sale { background: #b91c1c; color: #ffffff; }
.dp-b-dark {
  background: rgba(17, 24, 39, 0.78); color: #ffffff;
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
}
.dp-b-subtle {
  background: rgba(255, 255, 255, 0.9); color: #374151;
  border: 1px solid rgba(0,0,0,.08); backdrop-filter: blur(4px);
}
.dp-b-warn { background: rgba(124, 45, 18, 0.88); color: #ffedd5; }

.dp-save-btn {
  position: absolute; top: 8px; right: 8px; width: 30px; height: 30px; border-radius: 999px;
  border: 1px solid rgba(0,0,0,.08); background: rgba(255,255,255,.92); color: #374151; cursor: pointer;
  display: flex; align-items: center; justify-content: center; transition: background .15s, color .15s;
}
.dp-save-btn:hover { background: #ffffff; color: #111827; }
.dp-save-btn.saved { background: #111827; border-color: #111827; color: #ffffff; }

.dp-card-body { padding: 11px 12px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
.dp-card-brand {
  font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em;
  color: #6b7280; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dp-card-title {
  font-size: 13px; font-weight: 500; color: #111827; line-height: 1.35; cursor: pointer;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 35px;
}
.dp-card-price {
  display: flex; align-items: baseline; gap: 6px; margin-top: 2px;
  flex-wrap: wrap; font-variant-numeric: tabular-nums;
}
.dp-price-now { font-size: 14.5px; font-weight: 700; color: #111827; letter-spacing: -0.015em; }
.dp-price-now.is-discounted { color: #b91c1c; }
.dp-price-old { font-size: 12px; color: #9ca3af; text-decoration: line-through; }
.dp-promo-lbl {
  font-size: 10px; color: #4b5563; background: #f3f4f6;
  padding: 1px 6px; border-radius: 4px; font-weight: 500;
}

.dp-meta-row {
  font-size: 11px; color: #6b7280; margin-top: 1px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dp-metrics {
  display: flex; gap: 10px; align-items: center; flex-wrap: wrap;
  font-size: 11px; color: #6b7280; padding-top: 5px; margin-top: auto;
  font-variant-numeric: tabular-nums;
}
.dp-metrics span { display: inline-flex; align-items: center; gap: 3.5px; }

.dp-seller-row {
  display: flex; justify-content: space-between; align-items: center; font-size: 11px;
  color: #6b7280; padding-top: 7px; border-top: 1px solid #f3f4f6; margin-top: 4px; gap: 6px;
}
.dp-seller-info {
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  display: inline-flex; align-items: center; gap: 4px;
}
.dp-tag-mini {
  font-size: 9.5px; font-weight: 600; color: #374151; background: #f3f4f6;
  border: 1px solid #e5e7eb; padding: 0 4px; border-radius: 3px;
}
.dp-active-lbl { font-size: 10.5px; color: #9ca3af; }
.dp-active-lbl.inactive { color: #92400e; }
.dp-block-btn {
  background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 12px;
  line-height: 1; padding: 1px 4px; border-radius: 4px; flex-shrink: 0;
}
.dp-block-btn:hover { color: #b91c1c; background: #fef2f2; }
.dp-card-link {
  color: #111827; font-weight: 600; text-decoration: none; flex-shrink: 0;
  display: inline-flex; align-items: center; gap: 2px;
}
.dp-card-link:hover { text-decoration: underline; }

.dp-footer-bar {
  padding: 18px 0 34px; display: flex; justify-content: center; gap: 8px; flex-wrap: wrap;
  overflow-anchor: none;
}
.dp-sentinel { height: 24px; overflow-anchor: none; }

/* Modal */
.dp-modal-bg {
  position: fixed; inset: 0; background: rgba(17,24,39,.65); z-index: 2147483646;
  display: none; align-items: center; justify-content: center; padding: 20px;
  backdrop-filter: blur(2px);
}
.dp-modal-bg.open { display: flex; }
.dp-modal {
  background: #ffffff; border-radius: 14px; max-width: 1060px; width: 100%; max-height: 92vh;
  overflow: hidden; display: grid; grid-template-columns: 1.25fr 1fr;
  box-shadow: 0 24px 64px rgba(0,0,0,.32); border: 1px solid #e5e7eb;
}
.dp-modal-left { background: #111827; display: flex; flex-direction: column; position: relative; min-height: 500px; min-width: 0; }
.dp-modal-main-img {
  position: relative; flex: 1; display: flex; align-items: center; justify-content: center;
  overflow: hidden; min-height: 430px; max-height: 76vh; user-select: none;
}
.dp-modal-main-img img { width: 100%; height: 100%; object-fit: contain; cursor: zoom-in; display: block; }
.dp-modal-thumbs { display: flex; gap: 6px; padding: 8px 10px; overflow-x: auto; background: #1f2937; flex-shrink: 0; }
.dp-modal-thumbs img {
  width: 54px; height: 54px; object-fit: cover; border-radius: 5px;
  cursor: pointer; opacity: .55; border: 1.5px solid transparent; flex-shrink: 0;
}
.dp-modal-thumbs img.active { opacity: 1; border-color: #ffffff; }
.dp-modal-right { padding: 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dp-modal-desc {
  white-space: pre-wrap; font-size: 13px; line-height: 1.55; color: #374151; background: #fafafa;
  border: 1px solid #e5e7eb; border-radius: 8px; padding: 11px 13px; max-height: 210px; overflow-y: auto;
}

/* Modal & Lightbox Image Controls */
.dp-img-nav {
  position: absolute; top: 50%; transform: translateY(-50%);
  width: 36px; height: 36px; border-radius: 999px; border: 1px solid rgba(255,255,255,.22);
  background: rgba(17,24,39,.65); color: #ffffff; font-size: 22px; line-height: 1;
  display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 5;
  backdrop-filter: blur(4px);
}
.dp-img-nav:hover { background: #111827; }
.dp-nav-prev { left: 10px; }
.dp-nav-next { right: 10px; }
.dp-img-counter {
  position: absolute; bottom: 10px; left: 10px; background: rgba(17,24,39,.72); color: #f9fafb;
  font-size: 11px; font-weight: 600; padding: 4px 9px; border-radius: 999px; pointer-events: none;
  font-variant-numeric: tabular-nums;
}
.dp-img-zoom-pill {
  position: absolute; bottom: 10px; right: 10px; background: rgba(17,24,39,.74); color: #ffffff;
  border: 1px solid rgba(255,255,255,.2); font-size: 11.5px; font-weight: 500;
  padding: 5px 10px; border-radius: 999px; cursor: pointer; z-index: 5;
  display: inline-flex; align-items: center; gap: 5px;
}
.dp-img-zoom-pill:hover { background: #000000; }
.dp-img-floating-close {
  position: absolute; top: 10px; right: 10px; width: 34px; height: 34px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.24); background: rgba(17,24,39,.72); color: #ffffff;
  cursor: pointer; z-index: 6; display: flex; align-items: center; justify-content: center;
}

/* Fullscreen Lightbox */
.dp-lightbox {
  position: fixed; inset: 0; z-index: 2147483647; background: rgba(9,11,15,.96);
  display: none; align-items: center; justify-content: center;
}
.dp-lightbox.open { display: flex; }
.dp-lb-stage {
  width: 100vw; height: 100vh; overflow: auto; display: flex;
  align-items: center; justify-content: center; -webkit-overflow-scrolling: touch;
}
#dp-lb-img {
  width: 96vw; height: 88vh; object-fit: contain; cursor: zoom-in;
  user-select: none; display: block;
}
#dp-lb-img.zoomed {
  width: 190vw; height: auto; max-width: none; max-height: none;
  cursor: zoom-out; margin: auto;
}
.dp-lb-close {
  position: fixed; top: calc(14px + env(safe-area-inset-top, 0px)); right: 14px;
  width: 40px; height: 40px; border-radius: 999px; border: 1px solid rgba(255,255,255,.25);
  background: rgba(17,24,39,.8); color: #ffffff;
  cursor: pointer; z-index: 10; display: flex; align-items: center; justify-content: center;
}
.dp-lb-caption {
  position: fixed; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); left: 50%;
  transform: translateX(-50%); background: rgba(17,24,39,.8); color: #e5e7eb;
  font-size: 11.5px; font-weight: 500; padding: 5px 12px; border-radius: 999px;
  white-space: nowrap; pointer-events: none; z-index: 10;
}

/* Table View */
.dp-table-wrap { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 10px; overflow-x: auto; }
.dp-table { width: 100%; border-collapse: collapse; font-size: 12.5px; text-align: left; font-variant-numeric: tabular-nums; }
.dp-table th {
  background: #fafafa; color: #6b7280; font-size: 11px; font-weight: 600;
  text-transform: uppercase; letter-spacing: .04em;
  padding: 10px 12px; border-bottom: 1px solid #e5e7eb; white-space: nowrap;
}
.dp-table td { padding: 9px 12px; border-bottom: 1px solid #f3f4f6; vertical-align: middle; }
.dp-table tr:hover td { background: #fafafa; }
.dp-table-thumb { width: 40px; height: 48px; object-fit: cover; border-radius: 5px; cursor: pointer; background: #f3f4f6; }

.dp-qr-box {
  display: flex; align-items: center; gap: 12px; background: #fafafa; border: 1px solid #e5e7eb;
  border-radius: 8px; padding: 8px 10px; font-size: 11.5px; color: #4b5563;
}
.dp-filter-badge {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 17px; height: 17px; padding: 0 5px; border-radius: 999px;
  background: #111827; color: #ffffff; font-size: 10px; font-weight: 600; margin-left: 2px;
}
.dp-scroll-top {
  position: absolute; right: 16px; bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  width: 38px; height: 38px; border-radius: 999px; border: 1px solid #e5e7eb;
  background: rgba(255,255,255,.95); color: #111827;
  box-shadow: 0 6px 18px rgba(0,0,0,.1); cursor: pointer; z-index: 20;
  display: none; align-items: center; justify-content: center;
}
.dp-scroll-top.visible { display: flex; }
.dp-scroll-top:hover { background: #111827; color: #ffffff; border-color: #111827; }

.dp-modal-item-nav {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-top: 10px; border-top: 1px solid #f3f4f6; font-size: 12px; color: #6b7280;
  font-variant-numeric: tabular-nums;
}
.dp-modal-item-nav .dp-btn { padding: 6px 10px; font-size: 12px; }

/* Autocomplete Dropdown */
.dp-search-wrap { position: relative; flex: 1; min-width: 220px; display: flex; }
.dp-search-wrap .dp-search { width: 100%; min-width: 0; }
.dp-ac-list {
  display: none; position: absolute; top: calc(100% + 4px); left: 0; right: 0;
  background: #ffffff; border: 1px solid #e5e7eb; border-radius: 10px;
  box-shadow: 0 12px 28px rgba(0,0,0,.1); z-index: 60; max-height: 260px; overflow-y: auto;
}
.dp-ac-list.open { display: block; }
.dp-ac-item {
  width: 100%; border: none; background: transparent; padding: 9px 12px;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 13px; color: #111827; cursor: pointer; text-align: left;
  border-bottom: 1px solid #f3f4f6;
}
.dp-ac-item:last-child { border-bottom: none; }
.dp-ac-item:hover { background: #f9fafb; }
.dp-ac-item small {
  font-size: 10.5px; color: #6b7280; background: #f3f4f6;
  padding: 2px 7px; border-radius: 999px; flex-shrink: 0;
}

/* Modal Product Attributes & Seller Feedback */
.dp-detail-loading { font-size: 12px; color: #6b7280; padding: 4px 0; }
.dp-detail-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.dp-attr-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px;
  margin-bottom: 8px;
}
.dp-attr-item {
  background: #fafafa; border: 1px solid #e5e7eb; border-radius: 7px; padding: 6px 9px;
  display: flex; flex-direction: column; gap: 1px; font-size: 11.5px;
}
.dp-attr-item span { color: #6b7280; font-size: 10.5px; }
.dp-attr-item b { color: #111827; font-weight: 600; }
.dp-feedback-box {
  background: #fafafa; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px;
  font-size: 12px; color: #374151;
}
.dp-feedback-box summary { cursor: pointer; font-weight: 600; color: #111827; user-select: none; }
.dp-feedback-list { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; max-height: 150px; overflow-y: auto; }
.dp-feedback-row { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px; padding: 6px 8px; font-size: 11.5px; line-height: 1.4; }

#dp-progress { color: #374151; font-weight: 500; }
#dp-progress:empty { display: none; }
.dp-mobile-only { display: none; }
.dp-expand-btn { display: none; }
.dp-topbar-head { display: contents; }
.dp-topbar-collapsible { display: contents; }
.dp-search-row { display: contents; }
.dp-topbar-actions { display: contents; }
.dp-sidebar-backdrop { display: none; }
#dp-favs-btn { order: 95; }
#dp-close-btn { order: 99; }

@media (max-width: 768px) {
  #dp-fab {
    right: 12px;
    bottom: calc(74px + env(safe-area-inset-bottom, 0px));
    padding: 10px 15px;
    font-size: 12.5px;
  }

  #dp-root {
    padding-top: env(safe-area-inset-top, 0px);
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }

  .dp-mobile-only { display: inline-flex; align-items: center; justify-content: center; }
  .dp-hide-xs { display: none !important; }
  #dp-favs-btn, #dp-close-btn { order: 0; }

  .dp-topbar { padding: 6px 8px; gap: 5px; }
  .dp-topbar-head { display: flex; align-items: center; width: 100%; gap: 5px; }
  .dp-brand { font-size: 14.5px; margin-right: auto; white-space: nowrap; }
  .dp-brand span { font-size: 10px; padding: 1px 6px; }
  .dp-topbar-head .dp-btn { padding: 5px 8px; font-size: 12px; border-radius: 7px; }

  .dp-topbar-collapsible { display: flex; flex-direction: column; gap: 5px; width: 100%; }
  .dp-search-row { display: flex; gap: 5px; width: 100%; }
  .dp-search-wrap { flex: 1 1 auto; min-width: 0; }
  .dp-search {
    flex: 1 1 auto; min-width: 0; font-size: 16px;
    padding: 6px 10px; height: 34px;
  }
  .dp-search-row .dp-btn { padding: 0 12px; height: 34px; font-size: 12px; flex-shrink: 0; }
  .dp-topbar-actions {
    display: flex; align-items: center; gap: 5px; width: 100%;
    overflow-x: auto; padding-bottom: 1px; -webkit-overflow-scrolling: touch;
  }
  .dp-topbar-actions::-webkit-scrollbar { display: none; }
  .dp-topbar-actions .dp-btn, .dp-topbar-actions .dp-select {
    padding: 5px 9px; font-size: 11.5px; height: 30px; flex-shrink: 0;
  }

  #dp-root.dp-compact .dp-topbar-collapsible { display: none; }
  #dp-root.dp-compact .dp-statusbar:not(.is-scanning) { display: none; }
  #dp-root.dp-compact .dp-expand-btn { display: inline-flex; align-items: center; justify-content: center; }

  .dp-body { position: relative; }
  .dp-sidebar-backdrop.open {
    display: block; position: fixed; inset: 0;
    background: rgba(17, 24, 39, 0.45); z-index: 25;
  }
  .dp-sidebar {
    position: fixed; top: 0; bottom: 0; left: 0; width: min(86vw, 305px); z-index: 30;
    transform: translateX(-105%); transition: transform .22s ease;
    box-shadow: 12px 0 32px rgba(0, 0, 0, 0.18);
    padding-top: calc(14px + env(safe-area-inset-top, 0px));
    padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  }
  .dp-sidebar.open { transform: translateX(0); }
  .dp-sidebar .dp-input, .dp-sidebar .dp-select { font-size: 16px; }

  .dp-statusbar { padding: 5px 10px; font-size: 11px; gap: 4px; }
  .dp-stats {
    gap: 6px; overflow-x: auto; flex-wrap: nowrap;
    width: 100%; -webkit-overflow-scrolling: touch;
  }
  .dp-stats::-webkit-scrollbar { display: none; }

  .dp-grid-wrap { padding: 8px; }
  .dp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .dp-card { border-radius: 9px; }
  .dp-card-body { padding: 9px; gap: 3px; }
  .dp-card-title { font-size: 12px; min-height: 32px; }
  .dp-price-now { font-size: 13.5px; }
  .dp-price-old { font-size: 11px; }
  .dp-metrics { font-size: 10.5px; gap: 8px; }
  .dp-seller-row { font-size: 10.5px; }

  .dp-modal-bg { padding: 0; align-items: flex-end; }
  .dp-modal {
    display: flex; flex-direction: column; width: 100%;
    height: 95vh; max-height: 95vh; border-radius: 14px 14px 0 0;
    overflow-y: auto; -webkit-overflow-scrolling: touch;
  }
  .dp-modal-left { flex-shrink: 0; width: 100%; min-height: 0; }
  .dp-modal-main-img { flex-shrink: 0; width: 100%; height: 56vh; min-height: 340px; max-height: 540px; }
  .dp-modal-main-img img { width: 100%; height: 100%; object-fit: contain; }
  .dp-modal-thumbs img { width: 52px; height: 52px; }
  .dp-modal-right {
    flex-shrink: 0; overflow: visible;
    padding: 16px 15px calc(24px + env(safe-area-inset-bottom, 0px));
  }
  .dp-modal-desc { max-height: none; }
}

@media (max-width: 370px) {
  .dp-hide-xxs { display: none; }
}
`;
  (document.head || document.documentElement).appendChild(styleEl);
})();

(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const SAVED_KEY = 'sds_saved_items_v1';
  const LEGACY_SAVED_KEY = 'dp_saved_ids';
  const BLOCKED_SELLERS_KEY = 'sds_blocked_sellers_v1';
  const SAVED_SEARCHES_KEY = 'sds_saved_searches_v1';

  function loadSavedMap() {
    const map = new Map();
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        Object.entries(raw).forEach(([id, item]) => {
          map.set(Number(id), item);
        });
      }
      // Migrate legacy ID-only list if present
      const legacy = JSON.parse(localStorage.getItem(LEGACY_SAVED_KEY) || '[]');
      if (Array.isArray(legacy) && legacy.length) {
        let changed = false;
        legacy.forEach((id) => {
          const numId = Number(id);
          if (numId && !map.has(numId)) {
            map.set(numId, { id: numId, _archivedOnly: true });
            changed = true;
          }
        });
        if (changed) saveSavedMap(map);
      }
    } catch (_) {
      // Ignore corrupted storage
    }
    return map;
  }

  function saveSavedMap(map) {
    try {
      const obj = {};
      map.forEach((val, key) => {
        obj[String(key)] = val;
      });
      localStorage.setItem(SAVED_KEY, JSON.stringify(obj));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function compactItemForArchive(p) {
    return {
      id: p.id,
      title: p.title || '',
      description: p.description || '',
      brand: p.brand ? { title: p.brand.title } : null,
      owner: p.owner ? { nickname: p.owner.nickname, lastActiveDate: p.owner.lastActiveDate || '', feedback: p.owner.feedback || null } : null,
      price: p.price,
      _basePrice: p._basePrice,
      _finalPrice: p._finalPrice,
      _discountPct: p._discountPct,
      _hasPromo: p._hasPromo,
      _isRealDiscount: p._isRealDiscount,
      _isMultiBuy: p._isMultiBuy,
      _isInactiveSeller: Boolean(p._isInactiveSeller),
      _lastActive: p._lastActive || '',
      _colors: Array.isArray(p._colors) ? p._colors : [],
      _promoLabel: p._promoLabel,
      _url: p._url,
      _thumb: p._thumb,
      _freeShip: p._freeShip,
      _views: p._views,
      _bids: p._bids,
      _baskets: p._baskets,
      _likes: p._likes,
      _score: p._score,
      images: p.images ? p.images.slice(0, 5) : [],
      condition: p.condition,
      size: p.size,
      color: p.color,
      createdDate: p.createdDate || '',
      isFlashSale: Boolean(p.isFlashSale),
      hasCoupon: Boolean(p.hasCoupon),
      hasMinPriceBadge: Boolean(p.hasMinPriceBadge),
      allowBidding: Boolean(p.allowBidding),
      isBoosted: Boolean(p.isBoosted),
      defected: Boolean(p.defected),
      _savedAt: Date.now()
    };
  }

  function loadBlockedSellers() {
    try {
      const arr = JSON.parse(localStorage.getItem(BLOCKED_SELLERS_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr.map(s => String(s).toLowerCase()) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveBlockedSellers(set) {
    try {
      localStorage.setItem(BLOCKED_SELLERS_KEY, JSON.stringify([...set]));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function loadSavedSearches() {
    try {
      const arr = JSON.parse(localStorage.getItem(SAVED_SEARCHES_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveSavedSearches(list) {
    try {
      localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(list));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function exportBackup() {
    const savedObj = {};
    loadSavedMap().forEach((v, k) => { savedObj[String(k)] = v; });
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      savedItems: savedObj,
      blockedSellers: [...loadBlockedSellers()],
      savedSearches: loadSavedSearches()
    }, null, 2);
  }

  function importBackup(jsonText) {
    const data = JSON.parse(jsonText);
    if (!data || typeof data !== 'object') throw new Error('Geçersiz yedek dosyası.');
    if (data.savedItems && typeof data.savedItems === 'object') {
      const map = new Map();
      Object.entries(data.savedItems).forEach(([k, v]) => map.set(Number(k), v));
      saveSavedMap(map);
    }
    if (Array.isArray(data.blockedSellers)) {
      saveBlockedSellers(new Set(data.blockedSellers.map(s => String(s).toLowerCase())));
    }
    if (Array.isArray(data.savedSearches)) {
      saveSavedSearches(data.savedSearches);
    }
  }

  SDS.storage = {
    loadSavedMap,
    saveSavedMap,
    compactItemForArchive,
    loadBlockedSellers,
    saveBlockedSellers,
    loadSavedSearches,
    saveSavedSearches,
    exportBackup,
    importBackup
  };
})();

(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function parseTRPrice(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const s = String(val).replace(/[^\d.,]/g, '');
    if (!s) return 0;
    // Handle dot-decimal format like "499.90" when no comma is present
    if (!s.includes(',') && /^\d+\.\d{1,2}$/.test(s)) {
      const n = parseFloat(s);
      return Number.isFinite(n) ? n : 0;
    }
    const n = parseFloat(s.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }

  function formatTL(num) {
    return new Intl.NumberFormat('tr-TR').format(Math.round(num)) + ' TL';
  }

  function slugifyTR(str) {
    const map = { 'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'İ': 'i', 'I': 'i', 'ö': 'o', 'Ö': 'o', 'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u' };
    return String(str || '')
      .replace(/[çÇğĞıİIöÖşŞüÜ]/g, ch => map[ch] || ch)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function buildProductUrl(p) {
    const parts = [];
    const brand = p.brand?.title || '';
    if (brand && !/^di[gğ]er$/i.test(brand.trim())) parts.push(slugifyTR(brand));
    parts.push(slugifyTR(p.title || 'urun'));
    if (p.owner?.nickname) parts.push(slugifyTR(p.owner.nickname));
    parts.push(String(p.id));
    return `https://dolap.com/urun/${parts.filter(Boolean).join('-')}`;
  }

  function extractColorNames(p) {
    const names = [];
    if (Array.isArray(p?.colours)) {
      p.colours.forEach(c => {
        const t = c?.title?.trim();
        if (t && !names.includes(t)) names.push(t);
      });
    }
    const single = p?.color?.title?.trim();
    if (single && !names.includes(single)) names.push(single);
    return names;
  }

  function isInactiveSellerText(lastActive) {
    if (!lastActive) return false;
    const s = String(lastActive).toLocaleLowerCase('tr-TR');
    if (/\b(y[ıi]l|years?)\b/.test(s)) return true;
    if (/\b(ay|months?)\b/.test(s)) return true;
    const daysMatch = s.match(/(\d+)\s*(g[üu]n|days?)\b/);
    if (daysMatch && Number(daysMatch[1]) >= 30) return true;
    return false;
  }

  function enrichProduct(p) {
    const basePrice = parseTRPrice(p.price);
    const discPrice = p.promotionInfo?.discountedPrice ? parseTRPrice(p.promotionInfo.discountedPrice) : null;
    const hasPriceDrop = discPrice !== null && discPrice > 0 && discPrice < basePrice;
    const finalPrice = hasPriceDrop ? discPrice : basePrice;
    const discountPct = hasPriceDrop ? Math.round(((basePrice - discPrice) / basePrice) * 100) : 0;

    const promoLabel = p.promotionInfo?.discountLabel || '';
    const isMultiBuy = /çok\s*al|az\s*öde|alana|sepette/i.test(promoLabel);
    const isRealDiscount = hasPriceDrop && !isMultiBuy;

    const textBlob = `${p.title || ''} ${p.description || ''}`;
    const isSuspicious = /\b(whatsapp|whatsap|watsap|wp\s*[:\-]?\s*0?5\d{2}|05\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}|iban|havale|eft|kap[ıi]da\s*[öo]deme|elden\s*teslim|dm\s*(at|den|yaz)|instagram)\b/i.test(textBlob);

    const lastActive = p.owner?.lastActiveDate || '';
    const colors = extractColorNames(p);
    const sellerBadges = Array.isArray(p.sellerBadges) ? p.sellerBadges : [];
    const hasFastShip = sellerBadges.some(b => /24|h[ıi]zl[ıi]|ORDER_TO_CARGO/i.test(`${b?.name || ''} ${b?.type || ''}`));

    return {
      ...p,
      _basePrice: basePrice,
      _finalPrice: finalPrice,
      _discountPct: discountPct,
      _hasPromo: hasPriceDrop || Boolean(p.hasDiscountBadge),
      _isRealDiscount: isRealDiscount,
      _isMultiBuy: isMultiBuy,
      _isSuspicious: isSuspicious,
      _isInactiveSeller: isInactiveSellerText(lastActive),
      _isVacation: Boolean(p.owner?.vacationMode),
      _isSuperSeller: Boolean(p.isSuperSeller),
      _hasVideo: Boolean(p.hasVideo),
      _isOriginal: Boolean(p.originalityVerified),
      _hasFastShip: hasFastShip,
      _hasApprovedBid: Boolean(p.hasApprovedBid),
      _lastActive: lastActive,
      _colors: colors,
      _dealScore: 0,
      _belowMedianPct: 0,
      _promoLabel: promoLabel,
      _url: buildProductUrl(p),
      _thumb: p.thumbnailImage?.path || p.images?.[0]?.path || '',
      _freeShip: p.shipmentTerm === 'SELLER_PAYS',
      _views: p.socialProof?.viewCount || 0,
      _bids: p.socialProof?.bidCount || 0,
      _baskets: p.basketCount || 0,
      _likes: p.likeCount || 0,
      _score: p.sellerScore || 0
    };
  }

  function computeDealScores(items) {
    const prices = items
      .filter(p => p._finalPrice > 0 && !p.defected && !p._isSuspicious)
      .map(p => p._finalPrice)
      .sort((a, b) => a - b);

    if (prices.length < 4) {
      items.forEach(p => { p._dealScore = 0; p._belowMedianPct = 0; });
      return 0;
    }

    const mid = Math.floor(prices.length / 2);
    const median = prices.length % 2 !== 0 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;

    items.forEach(p => {
      if (median > 0 && p._finalPrice > 0 && p._finalPrice < median && !p.defected && !p._isSuspicious) {
        const belowPct = Math.round(((median - p._finalPrice) / median) * 100);
        p._belowMedianPct = belowPct;
        p._dealScore = belowPct + (p._isRealDiscount ? 15 : 0) + (p._freeShip ? 5 : 0);
      } else {
        p._belowMedianPct = 0;
        p._dealScore = 0;
      }
    });

    return median;
  }

  function extractFacets(items) {
    const brands = new Map();
    const colors = new Map();
    const sizes = new Map();

    items.forEach(p => {
      const b = p.brand?.title?.trim();
      if (b) brands.set(b, (brands.get(b) || 0) + 1);
      const itemColors = Array.isArray(p._colors) && p._colors.length ? p._colors : extractColorNames(p);
      itemColors.forEach(c => colors.set(c, (colors.get(c) || 0) + 1));
      const s = p.size?.title?.trim();
      if (s) sizes.set(s, (sizes.get(s) || 0) + 1);
    });

    const sortEntries = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
    return {
      brands: sortEntries(brands),
      colors: sortEntries(colors),
      sizes: sortEntries(sizes)
    };
  }

  function filterAndSortItems(items, f, savedMap, blockedSellers) {
    const kw = f.keyword.trim().toLocaleLowerCase('tr-TR');
    const exList = f.exclude.split(',').map(s => s.trim().toLocaleLowerCase('tr-TR')).filter(Boolean);

    const source = f.onlySaved
      ? Array.from(savedMap.values()).filter(p => !p._archivedOnly)
      : items;

    const out = source.filter(p => {
      if (blockedSellers && p.owner?.nickname && blockedSellers.has(p.owner.nickname.toLowerCase())) {
        return false;
      }
      if (f.minDiscount > 0 && p._discountPct < f.minDiscount) return false;
      if (f.onlyDiscounted && !p._hasPromo) return false;
      if (f.onlyRealDiscount && !p._isRealDiscount) return false;
      if (f.onlyFlash && !p.isFlashSale) return false;
      if (f.onlyCoupon && !p.hasCoupon) return false;
      if (f.onlyMinPriceBadge && !p.hasMinPriceBadge) return false;
      if (f.onlyFreeShip && !p._freeShip) return false;
      if (f.onlyBiddable && !p.allowBidding) return false;
      if (f.hideBoosted && p.isBoosted) return false;
      if (f.hideDefected && p.defected) return false;
      if (f.hideSuspicious && p._isSuspicious) return false;
      if (f.hideInactive && (p._isInactiveSeller || p._isVacation)) return false;
      if (f.onlyTrustedSeller && !p._isSuperSeller && !p._hasFastShip) return false;
      if (f.onlyVerifiedOrVideo && !p._hasVideo && !p._isOriginal) return false;
      if (f.onlySaved && !savedMap.has(p.id)) return false;
      if (f.brand && (p.brand?.title?.trim() || '') !== f.brand) return false;
      if (f.color) {
        const itemColors = Array.isArray(p._colors) && p._colors.length ? p._colors : extractColorNames(p);
        if (!itemColors.includes(f.color)) return false;
      }
      if (f.size && (p.size?.title?.trim() || '') !== f.size) return false;

      if (kw || exList.length) {
        const hay = `${p.title || ''} ${p.description || ''} ${p.brand?.title || ''}`.toLocaleLowerCase('tr-TR');
        if (kw && !hay.includes(kw)) return false;
        if (exList.some(ex => hay.includes(ex))) return false;
      }
      return true;
    });

    switch (f.sort) {
      case 'DEAL_DESC': out.sort((a, b) => b._dealScore - a._dealScore || a._finalPrice - b._finalPrice); break;
      case 'DISC_DESC': out.sort((a, b) => b._discountPct - a._discountPct || a._finalPrice - b._finalPrice); break;
      case 'PRICE_ASC': out.sort((a, b) => a._finalPrice - b._finalPrice); break;
      case 'PRICE_DESC': out.sort((a, b) => b._finalPrice - a._finalPrice); break;
      case 'LIKES_DESC': out.sort((a, b) => b._likes - a._likes); break;
      case 'BASKET_DESC': out.sort((a, b) => b._baskets - a._baskets); break;
      case 'VIEWS_DESC': out.sort((a, b) => b._views - a._views); break;
      case 'SCORE_DESC': out.sort((a, b) => b._score - a._score); break;
    }
    return out;
  }

  function isNewerVersion(current, remote) {
    if (!current || !remote) return false;
    const parse = (v) => String(v).trim().replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const cur = parse(current);
    const rem = parse(remote);
    const len = Math.max(cur.length, rem.length);
    for (let i = 0; i < len; i++) {
      const a = cur[i] || 0;
      const b = rem[i] || 0;
      if (b > a) return true;
      if (b < a) return false;
    }
    return false;
  }

  SDS.analyzer = {
    esc,
    parseTRPrice,
    formatTL,
    slugifyTR,
    buildProductUrl,
    enrichProduct,
    computeDealScores,
    extractFacets,
    filterAndSortItems,
    isNewerVersion
  };
})();

(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  async function fetchPage(apiState, pageNum, onRetry) {
    const params = new URLSearchParams();
    if (apiState.text.trim()) params.set('text', apiState.text.trim());
    params.set('order', apiState.order || 'SUITABLE');
    params.set('page', String(pageNum));
    if (apiState.categoryId) params.set('categoryId', apiState.categoryId);
    if (apiState.condition) params.set('condition', apiState.condition);
    if (apiState.minPrice) params.set('minPrice', apiState.minPrice);
    if (apiState.maxPrice) params.set('maxPrice', apiState.maxPrice);

    const url = `/api/dolap/search?${params.toString()}`;
    const maxRetries = 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const res = await fetch(url, {
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' }
      });

      if (res.status === 429) {
        if (attempt === maxRetries) {
          throw new Error('RATE_LIMIT');
        }
        const retryAfter = parseInt(res.headers.get('Retry-After') || '0', 10);
        const waitMs = retryAfter > 0 ? retryAfter * 1000 : (2000 * Math.pow(2, attempt));
        if (onRetry) onRetry(attempt + 1, maxRetries, waitMs);
        await sleep(waitMs);
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    }
  }

  const detailCache = new Map();

  async function fetchProductDetail(id) {
    const key = String(id);
    if (detailCache.has(key)) return detailCache.get(key);
    const res = await fetch(`/api/dolap/product/${encodeURIComponent(key)}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    detailCache.set(key, data);
    return data;
  }

  async function fetchAutocomplete(keyword) {
    const kw = String(keyword || '').trim();
    if (kw.length < 2) return [];
    const res = await fetch(`/api/dolap/autocomplete?keyword=${encodeURIComponent(kw)}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.suggestions) ? data.suggestions : [];
  }

  SDS.api = {
    sleep,
    fetchPage,
    fetchProductDetail,
    fetchAutocomplete
  };
})();

(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  // Minimal zero-dependency QR code SVG generator (Byte mode, ECC-L, Versions 1-6)
  // Generates a deterministic scannable matrix for short/medium URLs.
  const QR = (() => {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 285;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

    function rsGenPoly(deg) {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) {
          next[j] ^= p[j];
          next[j + 1] ^= gfMul(p[j], EXP[i]);
        }
        p = next;
      }
      return p;
    }

    function rsEncode(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const res = new Uint8Array(data.length + ecLen);
      res.set(data);
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    // Version capacities for Byte mode, ECC-L: [totalDataBytes, ecBytes]
    const VERSIONS = [
      null,
      [19, 7],   // V1: 21x21
      [34, 10],  // V2: 25x25
      [55, 15],  // V3: 29x29
      [80, 20],  // V4: 33x33
      [108, 26], // V5: 37x37
      [136, 36]  // V6: 41x41 (single block approx)
    ];

    const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

    function encode(text) {
      const bytes = new TextEncoder().encode(text);
      let ver = 1;
      while (ver < VERSIONS.length && bytes.length + 2 > VERSIONS[ver][0]) ver++;
      if (ver >= VERSIONS.length) return null;

      const [dataCap, ecLen] = VERSIONS[ver];
      const size = ver * 4 + 17;

      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      };

      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, 8);
      for (const b of bytes) pushBits(b, 8);
      pushBits(0, Math.min(4, dataCap * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);

      const data = new Uint8Array(dataCap);
      for (let i = 0; i < bits.length / 8; i++) {
        let byte = 0;
        for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
        data[i] = byte;
      }
      for (let i = bits.length / 8, pad = 0; i < dataCap; i++, pad++) {
        data[i] = pad % 2 === 0 ? 0xec : 0x11;
      }

      const ec = rsEncode(data, ecLen);
      const codewords = new Uint8Array(dataCap + ecLen);
      codewords.set(data);
      codewords.set(ec, dataCap);

      const mod = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
      const setFinder = (r, c) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const rr = r + dr, cc = c + dc;
            if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            mod[rr][cc] = inOuter && (onBorder || inInner) ? 1 : 0;
          }
        }
      };

      setFinder(0, 0);
      setFinder(0, size - 7);
      setFinder(size - 7, 0);

      for (let i = 8; i < size - 8; i++) {
        mod[6][i] = i % 2 === 0 ? 1 : 0;
        mod[i][6] = i % 2 === 0 ? 1 : 0;
      }
      mod[size - 8][8] = 1;

      const al = ALIGN[ver];
      if (al.length) {
        const r = al[1], c = al[1];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            mod[r + dr][c + dc] = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) ? 1 : 0;
          }
        }
      }

      // Reserve format info
      for (let i = 0; i < 9; i++) {
        if (mod[8][i] === -1) mod[8][i] = 0;
        if (mod[i][8] === -1) mod[i][8] = 0;
      }
      for (let i = size - 8; i < size; i++) {
        if (mod[8][i] === -1) mod[8][i] = 0;
        if (mod[i][8] === -1) mod[i][8] = 0;
      }

      // Place data bits (mask 0: (r + c) % 2 === 0)
      let bitIdx = 0;
      const totalBits = codewords.length * 8;
      let dir = -1;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let i = 0; i < size; i++) {
          const row = dir === -1 ? size - 1 - i : i;
          for (let d = 0; d < 2; d++) {
            const c = col - d;
            if (mod[row][c] !== -1) continue;
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            if ((row + c) % 2 === 0) bit ^= 1;
            mod[row][c] = bit;
          }
        }
        dir *= -1;
      }

      // Format info for ECC-L (01), Mask 0 (000) -> 0x77c4 (15 bits)
      const fmt = 0x77c4;
      for (let i = 0; i < 15; i++) {
        const b = (fmt >> (14 - i)) & 1;
        if (i < 6) mod[8][i] = b;
        else if (i < 8) mod[8][i + 1] = b;
        else mod[8][size - 15 + i] = b;

        if (i < 8) mod[size - 1 - i][8] = b;
        else if (i < 9) mod[15 - i][8] = b;
        else mod[14 - i][8] = b;
      }

      return mod;
    }

    function toSVG(text, pxSize = 110) {
      const mat = encode(text);
      if (!mat) return '';
      const n = mat.length;
      let paths = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mat[r][c] === 1) paths += `M${c},${r}h1v1h-1z`;
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${paths}" fill="#0f172a"/></svg>`;
    }

    return { toSVG };
  })();

  SDS.qrcode = QR;
})();

(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const ICONS = {
    radar: '<svg class="dp-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6M11 8v6"/></svg>',
    search: '<svg class="dp-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    sliders: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#fff"/><circle cx="15" cy="12" r="2" fill="#fff"/><circle cx="10" cy="18" r="2" fill="#fff"/></svg>',
    bookmark: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>',
    bookmarkFill: '<svg class="dp-ico dp-ico-fill" viewBox="0 0 24 24"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>',
    table: '<svg class="dp-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>',
    grid: '<svg class="dp-ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    bell: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>',
    close: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    expand: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    share: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="m16 6-4-4-4 4M12 2v13"/></svg>',
    check: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
    up: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="m18 15-6-6-6 6"/></svg>',
    ext: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    heart: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.7-7.5-10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.8c0 5.6-7.5 10.3-7.5 10.3z"/></svg>',
    bag: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>',
    eye: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    msg: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M21 14a2 2 0 0 1-2 2H8l-5 4V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };

  const CATEGORIES = [
    { id: '', label: 'Tüm Kategoriler' },
    { id: '60005', label: 'Giyim' },
    { id: '60000', label: 'Aksesuar' },
    { id: '60002', label: 'Ayakkabı' },
    { id: '60003', label: 'Elektronik' },
    { id: '60004', label: 'Ev ve Yaşam' },
    { id: '60001', label: 'Anne & Bebek & Çocuk' },
    { id: '60006', label: 'Kitap & Kırtasiye & Hobi' },
    { id: '60007', label: 'Kozmetik' },
    { id: '60010', label: 'Spor Aletleri' },
    { id: '60008', label: 'Otomobil & Motosiklet' },
    { id: '60009', label: 'Pet Shop' }
  ];

  const CONDITIONS = {
    NEW_WITH_TAGS: 'Yeni & Etiketli',
    LIKE_NEW: 'Yeni',
    GENTLY_WORN: 'Az Kullanılmış'
  };

  const CHUNK_SIZE = 60;
  let currentFiltered = [];
  let renderedCount = 0;
  let observer = null;

  const $ = (id) => document.getElementById(id);
  const parser = new DOMParser();

  function toFragment(html, isTableRow = false) {
    const wrapped = isTableRow ? `<table><tbody>${html}</tbody></table>` : html;
    const doc = parser.parseFromString(wrapped, 'text/html');
    const source = isTableRow ? doc.querySelector('tbody') : doc.body;
    const frag = document.createDocumentFragment();
    while (source && source.firstChild) {
      frag.appendChild(source.firstChild);
    }
    return frag;
  }

  function setHTML(el, html) {
    if (!el) return;
    el.replaceChildren(toFragment(html, el.tagName === 'TBODY'));
  }

  function appendHTML(el, html) {
    if (!el) return;
    el.appendChild(toFragment(html, el.tagName === 'TBODY'));
  }

  function buildShell(state) {
    ['dp-fab', 'dp-root'].forEach(id => document.getElementById(id)?.remove());

    const fab = document.createElement('button');
    fab.id = 'dp-fab';
    setHTML(fab, `${ICONS.radar}<span>Fırsat Tarayıcı</span>`);
    document.documentElement.appendChild(fab);

    const root = document.createElement('div');
    root.id = 'dp-root';
    setHTML(root, `
      <div class="dp-topbar" id="dp-topbar">
        <div class="dp-topbar-head">
          <div class="dp-brand">Deal Scanner <span id="dp-ver-badge">v1.9</span></div>
          <button id="dp-update-btn" class="dp-btn dp-update-btn" style="display:none;" title="Yeni sürüm mevcut"></button>
          <button id="dp-expand-top" class="dp-btn dp-expand-btn" title="Arama çubuğunu göster">${ICONS.search}</button>
          <button id="dp-favs-btn" class="dp-btn dp-favs-btn" title="Kaydedilen İlanlar">${ICONS.bookmark}<span class="dp-hide-xs">Favoriler</span> (<b id="dp-favs-count">0</b>)</button>
          <button id="dp-filter-toggle" class="dp-btn dp-mobile-only">${ICONS.sliders}<span class="dp-hide-xxs">Filtre</span></button>
          <button id="dp-close-btn" class="dp-btn">${ICONS.close}<span class="dp-hide-xs">Kapat</span></button>
        </div>
        <div class="dp-topbar-collapsible">
          <div class="dp-search-row">
            <div class="dp-search-wrap">
              <input id="dp-q" class="dp-input dp-search" type="search" autocomplete="off" placeholder="Marka, model veya anahtar kelime ara..." />
              <div id="dp-ac-list" class="dp-ac-list"></div>
            </div>
            <button id="dp-search-btn" class="dp-btn dp-btn-primary">Ara (60)</button>
          </div>
          <div class="dp-topbar-actions">
            <select id="dp-order" class="dp-select">
              <option value="SUITABLE">Önerilen</option>
              <option value="PRICE_ASC">Fiyat: Artan</option>
              <option value="PRICE_DESC">Fiyat: Azalan</option>
              <option value="NEWEST">En Yeniler</option>
              <option value="MOST_LIKED">En Çok Beğenilen</option>
            </select>
            <button id="dp-scan5-btn" class="dp-btn dp-btn-warn">Tara (300)</button>
            <button id="dp-scan25-btn" class="dp-btn dp-btn-warn">Derin Tara (1000)</button>
            <button id="dp-slice-btn" class="dp-btn dp-btn-warn" title="Fiyat aralıklarına bölerek tara">Fiyat Dilimli</button>
            <button id="dp-stop-btn" class="dp-btn dp-btn-danger" style="display:none;">Durdur</button>
            <button id="dp-view-btn" class="dp-btn" title="Görünüm Değiştir">${ICONS.table}<span>Tablo</span></button>
            <button id="dp-watch-btn" class="dp-btn" title="60 saniyede bir yeni ilan kontrolü">${ICONS.bell}<span>Alarm</span></button>
            <button id="dp-csv-btn" class="dp-btn" title="Listeyi CSV olarak indir">CSV</button>
          </div>
        </div>
      </div>

      <div class="dp-body">
        <div class="dp-sidebar-backdrop" id="dp-sidebar-backdrop"></div>
        <aside class="dp-sidebar" id="dp-sidebar">
          <div class="dp-mobile-only" style="justify-content:space-between;width:100%;padding-bottom:10px;border-bottom:1px solid #e5e7eb;">
            <b style="font-size:13.5px;letter-spacing:-0.01em;">Filtreler ve Sıralama</b>
            <button id="dp-sidebar-close" class="dp-btn dp-btn-primary" style="padding:5px 12px;font-size:12px;">Uygula</button>
          </div>

          <div>
            <div class="dp-sec-title">Sunucu Filtreleri</div>
            <div style="display:flex;flex-direction:column;gap:7px;">
              <select id="dp-cat" class="dp-select">
                ${CATEGORIES.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}
              </select>
              <select id="dp-cond" class="dp-select">
                <option value="">Tüm Durumlar</option>
                <option value="NEW_WITH_TAGS">Yeni &amp; Etiketli</option>
                <option value="LIKE_NEW">Yeni</option>
                <option value="GENTLY_WORN">Az Kullanılmış</option>
              </select>
              <div class="dp-row">
                <input id="dp-minp" class="dp-input" type="number" min="0" placeholder="Min TL" />
                <input id="dp-maxp" class="dp-input" type="number" min="0" placeholder="Max TL" />
              </div>
              <button id="dp-apply-api" class="dp-btn dp-btn-primary">Filtreleri Uygula</button>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Yerel Sıralama</div>
            <select id="dp-local-sort" class="dp-select" style="width:100%;">
              <option value="API">Varsayılan Sıra</option>
              <option value="DEAL_DESC">Piyasa Altı Fırsat</option>
              <option value="DISC_DESC">En Yüksek İndirim %</option>
              <option value="PRICE_ASC">En Düşük Fiyat</option>
              <option value="PRICE_DESC">En Yüksek Fiyat</option>
              <option value="LIKES_DESC">En Çok Beğeni</option>
              <option value="BASKET_DESC">En Çok Sepette</option>
              <option value="VIEWS_DESC">En Çok Görüntülenen</option>
              <option value="SCORE_DESC">Satıcı Puanı</option>
            </select>
          </div>

          <div>
            <div class="dp-sec-title">Fırsat ve Kalite</div>
            <div style="margin-bottom:8px;">
              <label style="font-size:12px;color:#4b5563;display:flex;justify-content:space-between;">
                <span>Min. İndirim Oranı</span><b id="dp-mindisc-val" style="color:#111827;">%0</b>
              </label>
              <input id="dp-mindisc" type="range" min="0" max="80" step="5" value="0" style="width:100%;accent-color:#111827;" />
            </div>
            <label class="dp-check"><input type="checkbox" id="dp-f-realdisc" /> <span>Gerçek İndirim (Çok Al Hariç)</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-disc" /> <span>Tüm İndirim ve Kampanyalar</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-flash" /> <span>Flash İndirim</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-coupon" /> <span>Kuponlu Ürünler</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-minprice" /> <span>En Düşük Fiyat Etiketli</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-freeship" /> <span>Ücretsiz Kargo</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-bid" /> <span>Teklife Açık</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-trusted" /> <span>Hızlı Kargo / Süper Satıcı</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-verified" /> <span>Videolu veya Orijinal</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-noboost" /> <span>Öne Çıkanları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-nodefect" /> <span>Kusurluları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-nosuspicious" /> <span>Şüpheli İlanları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-noinactive" /> <span>Pasif / Tatildekileri Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-saved" /> <span>Yalnızca Favoriler</span></label>
          </div>

          <div>
            <div class="dp-sec-title">Dinamik Özellikler</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <select id="dp-f-brand" class="dp-select"><option value="">Tüm Markalar</option></select>
              <select id="dp-f-color" class="dp-select"><option value="">Tüm Renkler</option></select>
              <select id="dp-f-size" class="dp-select"><option value="">Tüm Bedenler</option></select>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Metin Filtresi</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <input id="dp-kw" class="dp-input" type="text" placeholder="İçersin: ör. keten, etiketli" />
              <input id="dp-ex" class="dp-input" type="text" placeholder="Hariç tut: ör. defolu, replika" />
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Kayıtlı Aramalar</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <select id="dp-saved-searches" class="dp-select"><option value="">Kayıtlı arama seç...</option></select>
              <div class="dp-row">
                <button id="dp-save-search-btn" class="dp-btn" style="padding:5px 8px;font-size:11.5px;">Kaydet</button>
                <button id="dp-del-search-btn" class="dp-btn" style="padding:5px 8px;font-size:11.5px;">Sil</button>
              </div>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Gizlenen Satıcılar</div>
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#6b7280;">
              <span id="dp-blocked-count">Engelli: 0 satıcı</span>
              <button id="dp-clear-blocked" class="dp-btn" style="padding:4px 8px;font-size:11px;">Temizle</button>
            </div>
          </div>

          <button id="dp-reset-local" class="dp-btn">Filtreleri Sıfırla</button>
          <div class="dp-row">
            <button id="dp-export-json" class="dp-btn" style="font-size:11.5px;">Yedek İndir</button>
            <button id="dp-import-json" class="dp-btn" style="font-size:11.5px;">Yedek Yükle</button>
            <input id="dp-import-file" type="file" accept="application/json" style="display:none;" />
          </div>
        </aside>

        <main class="dp-main">
          <div class="dp-statusbar">
            <div class="dp-stats" id="dp-stats">Hazır</div>
            <div id="dp-progress"></div>
          </div>

          <div class="dp-grid-wrap" id="dp-grid-wrap">
            <div class="dp-grid" id="dp-grid"></div>
            <div id="dp-sentinel" class="dp-sentinel"></div>
            <div class="dp-footer-bar">
              <button id="dp-more1" class="dp-btn">+60 Ürün</button>
              <button id="dp-more5" class="dp-btn">+200 Ürün</button>
              <button id="dp-more15" class="dp-btn">+500 Ürün</button>
            </div>
          </div>
          <button id="dp-scroll-top" class="dp-scroll-top" title="En Üste Dön">${ICONS.up}</button>
        </main>
      </div>

      <div class="dp-modal-bg" id="dp-modal-bg">
        <div class="dp-modal" id="dp-modal"></div>
      </div>

      <div class="dp-lightbox" id="dp-lightbox">
        <button class="dp-lb-close" id="dp-lb-close" title="Kapat">${ICONS.close}</button>
        <button class="dp-img-nav dp-nav-prev" data-lbnav="-1" title="Önceki">‹</button>
        <div class="dp-lb-stage" id="dp-lb-stage">
          <img id="dp-lb-img" src="" alt="" />
        </div>
        <button class="dp-img-nav dp-nav-next" data-lbnav="1" title="Sonraki">›</button>
        <div class="dp-lb-caption" id="dp-lb-caption"></div>
      </div>
    `);
    document.documentElement.appendChild(root);

    $('dp-q').value = state.api.text;
    return { fab, root };
  }

  function buildCardBadges(p, formatTL) {
    const out = [];
    // Slot 1: Single strongest price signal
    if (p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice) {
      out.push(`<span class="dp-badge dp-b-sale">Düştü (${formatTL(p._priceDroppedFrom)})</span>`);
    } else if (p._discountPct > 0 && p._isRealDiscount) {
      out.push(`<span class="dp-badge dp-b-sale">-%${p._discountPct}</span>`);
    } else if (p._belowMedianPct >= 25) {
      out.push(`<span class="dp-badge dp-b-dark">%${p._belowMedianPct} Piyasa Altı</span>`);
    } else if (p._discountPct > 0) {
      out.push(`<span class="dp-badge dp-b-subtle">-%${p._discountPct} Çoklu Alım</span>`);
    }

    // Slot 2: At most one secondary status/quality tag
    if (p._isSuspicious) {
      out.push(`<span class="dp-badge dp-b-warn">Şüpheli İlan</span>`);
    } else if (p.defected) {
      out.push(`<span class="dp-badge dp-b-warn">Kusurlu</span>`);
    } else if (p._isVacation) {
      out.push(`<span class="dp-badge dp-b-subtle">Satıcı Tatilde</span>`);
    } else if (p._isOriginal) {
      out.push(`<span class="dp-badge dp-b-dark">Orijinal</span>`);
    } else if (p._hasVideo) {
      out.push(`<span class="dp-badge dp-b-subtle">Videolu</span>`);
    } else if (p.isBoosted) {
      out.push(`<span class="dp-badge dp-b-subtle">Öne Çıkan</span>`);
    }
    return out.join('');
  }

  function renderCardHTML(p, savedMap) {
    const { esc, formatTL } = SDS.analyzer;
    const isSaved = savedMap.has(p.id);
    const hasSaleColor = (p._discountPct > 0 && p._isRealDiscount) || (p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice);

    const metaParts = [];
    const condLabel = CONDITIONS[p.condition] || p.condition || '';
    if (condLabel) metaParts.push(esc(condLabel));
    if (p._freeShip) metaParts.push('Ücretsiz Kargo');
    else if (p.hasCoupon) metaParts.push('Kuponlu');
    else if (p.allowBidding) metaParts.push('Teklife Açık');

    const sellerTags = [];
    if (p._isSuperSeller) sellerTags.push('<span class="dp-tag-mini" title="Süper Satıcı">Süper</span>');
    else if (p._hasFastShip) sellerTags.push('<span class="dp-tag-mini" title="Ort. 24 Saatte Kargolar">24s</span>');

    return `
      <article class="dp-card" data-id="${p.id}">
        <div class="dp-thumb" data-open="${p.id}">
          <img loading="lazy" src="${esc(p._thumb)}" alt="${esc(p.title)}" />
          <div class="dp-badges-tl">${buildCardBadges(p, formatTL)}</div>
          <button class="dp-save-btn ${isSaved ? 'saved' : ''}" data-save="${p.id}" title="Favorilere Kaydet">
            ${isSaved ? ICONS.bookmarkFill : ICONS.bookmark}
          </button>
        </div>
        <div class="dp-card-body">
          <div class="dp-card-brand">${esc(p.brand?.title || 'Markasız')}${p.size?.title ? ' · ' + esc(p.size.title) : ''}</div>
          <div class="dp-card-title" data-open="${p.id}" title="${esc(p.title)}">${esc(p.title)}</div>
          <div class="dp-card-price">
            <span class="dp-price-now ${hasSaleColor ? 'is-discounted' : ''}">${formatTL(p._finalPrice)}</span>
            ${p._discountPct > 0 ? `<span class="dp-price-old">${formatTL(p._basePrice)}</span>` : ''}
            ${p._promoLabel && !p._isRealDiscount ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
          </div>
          <div class="dp-meta-row">${metaParts.join(' · ')}</div>
          <div class="dp-metrics">
            <span title="Beğeni">${ICONS.heart} ${p._likes}</span>
            <span title="Sepette">${ICONS.bag} ${p._baskets}</span>
            <span title="Görüntülenme">${ICONS.eye} ${p._views}</span>
            ${p._bids ? `<span title="Teklif">${ICONS.msg} ${p._bids}</span>` : ''}
          </div>
          <div class="dp-seller-row">
            <span class="dp-seller-info">
              ${sellerTags.join('')}
              <span>@${esc(p.owner?.nickname || '-')}${p._score ? ` (${p._score})` : ''}</span>
              ${p._lastActive ? `<span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}">· ${esc(p._lastActive)}</span>` : ''}
              ${p.owner?.nickname ? `<button class="dp-block-btn" data-block="${esc(p.owner.nickname)}" title="Bu satıcıyı gizle">×</button>` : ''}
            </span>
            <a class="dp-card-link" href="${esc(p._url)}" target="_blank" rel="noopener">İlan ${ICONS.ext}</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderTableRowHTML(p, savedMap) {
    const { esc, formatTL } = SDS.analyzer;
    const isSaved = savedMap.has(p.id);
    const hasSaleColor = p._discountPct > 0 && p._isRealDiscount;
    return `
      <tr data-id="${p.id}">
        <td><img class="dp-table-thumb" data-open="${p.id}" src="${esc(p._thumb)}" loading="lazy" alt="" /></td>
        <td>
          <div style="font-size:10.5px;font-weight:600;color:#6b7280;text-transform:uppercase;">${esc(p.brand?.title || '-')}${p.size?.title ? ' · ' + esc(p.size.title) : ''}</div>
          <div style="font-weight:500;color:#111827;cursor:pointer;max-width:290px;" data-open="${p.id}">${esc(p.title)}</div>
        </td>
        <td>
          <b style="color:${hasSaleColor ? '#b91c1c' : '#111827'};">${formatTL(p._finalPrice)}</b>
          ${p._discountPct > 0 ? `<div style="font-size:11px;color:#9ca3af;text-decoration:line-through;">${formatTL(p._basePrice)}</div>` : ''}
        </td>
        <td>${p._discountPct > 0 ? `-%${p._discountPct}` : '—'}</td>
        <td>${p._belowMedianPct >= 25 ? `-%${p._belowMedianPct}` : '—'}</td>
        <td style="white-space:nowrap;color:#6b7280;">${ICONS.heart} ${p._likes} &nbsp; ${ICONS.bag} ${p._baskets} &nbsp; ${ICONS.eye} ${p._views}</td>
        <td style="color:#4b5563;">@${esc(p.owner?.nickname || '-')}</td>
        <td style="white-space:nowrap;">
          <button class="dp-btn ${isSaved ? 'dp-favs-active' : ''}" style="padding:5px 8px;" data-save="${p.id}" title="Favori">${isSaved ? ICONS.bookmarkFill : ICONS.bookmark}</button>
          <a class="dp-btn dp-btn-primary" style="padding:5px 10px;font-size:12px;text-decoration:none;" href="${esc(p._url)}" target="_blank" rel="noopener">Aç ${ICONS.ext}</a>
        </td>
      </tr>
    `;
  }

  function appendNextChunk(state, customSize = CHUNK_SIZE) {
    if (renderedCount >= currentFiltered.length) return;
    const limit = Math.max(1, customSize);
    const slice = currentFiltered.slice(renderedCount, renderedCount + limit);
    if (state.viewMode === 'table') {
      const tbody = $('dp-tbody');
      if (tbody) appendHTML(tbody, slice.map(p => renderTableRowHTML(p, state.savedMap)).join(''));
    } else {
      const grid = $('dp-grid');
      appendHTML(grid, slice.map(p => renderCardHTML(p, state.savedMap)).join(''));
    }
    renderedCount += slice.length;
  }

  function isSamePrefix(oldList, newList, count) {
    if (count <= 0 || newList.length < count || oldList.length < count) return false;
    for (let i = 0; i < count; i++) {
      if (oldList[i]?.id !== newList[i]?.id) return false;
    }
    return true;
  }

  function ensureObserver(state) {
    if (observer) observer.disconnect();
    const sentinel = $('dp-sentinel');
    const wrap = $('dp-grid-wrap');
    if (!sentinel || !wrap) return;

    observer = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        appendNextChunk(state);
      }
    }, { root: wrap, rootMargin: '400px' });

    observer.observe(sentinel);
  }

  function updateDynamicFacets(state) {
    const { esc } = SDS.analyzer;
    const facets = SDS.analyzer.extractFacets(state.items);
    const fill = (id, list, current, defaultLabel) => {
      const el = $(id);
      if (!el) return;
      const top = list.slice(0, 60);
      if (current && !top.some(x => x.name === current)) {
        top.push({ name: current, count: 0 });
      }
      setHTML(el, `<option value="">${defaultLabel}</option>` +
        top.map(x => `<option value="${esc(x.name)}">${esc(x.name)}${x.count ? ` (${x.count})` : ''}</option>`).join(''));
      el.value = current || '';
    };
    fill('dp-f-brand', facets.brands, state.local.brand, 'Tüm Markalar');
    fill('dp-f-color', facets.colors, state.local.color, 'Tüm Renkler');
    fill('dp-f-size', facets.sizes, state.local.size, 'Tüm Bedenler');
    const blkEl = $('dp-blocked-count');
    if (blkEl) blkEl.textContent = `Gizli: ${state.blockedSellers.size} satıcı`;
    const ssEl = $('dp-saved-searches');
    if (ssEl && Array.isArray(state.savedSearches)) {
      const cur = ssEl.value;
      setHTML(ssEl, `<option value="">Kayıtlı arama seç (${state.savedSearches.length})</option>` +
        state.savedSearches.map((s, idx) => `<option value="${idx}">${esc(s.name)}</option>`).join(''));
      ssEl.value = cur;
    }
  }

  function updateFavsButton(state) {
    const countEl = $('dp-favs-count');
    if (countEl) countEl.textContent = String(state.savedMap.size);
    const btn = $('dp-favs-btn');
    if (btn) btn.classList.toggle('dp-favs-active', Boolean(state.local.onlySaved));
  }

  function updateFilterBadge(state) {
    const f = state.local;
    const count =
      (f.minDiscount > 0 ? 1 : 0) +
      (f.onlyRealDiscount ? 1 : 0) +
      (f.onlyDiscounted ? 1 : 0) +
      (f.onlyFlash ? 1 : 0) +
      (f.onlyCoupon ? 1 : 0) +
      (f.onlyMinPriceBadge ? 1 : 0) +
      (f.onlyFreeShip ? 1 : 0) +
      (f.onlyBiddable ? 1 : 0) +
      (f.hideBoosted ? 1 : 0) +
      (f.hideDefected ? 1 : 0) +
      (f.hideSuspicious ? 1 : 0) +
      (f.hideInactive ? 1 : 0) +
      (f.onlyTrustedSeller ? 1 : 0) +
      (f.onlyVerifiedOrVideo ? 1 : 0) +
      (f.brand ? 1 : 0) +
      (f.color ? 1 : 0) +
      (f.size ? 1 : 0) +
      (f.keyword?.trim() ? 1 : 0) +
      (f.exclude?.trim() ? 1 : 0) +
      (f.sort && f.sort !== 'API' ? 1 : 0) +
      (state.api.categoryId ? 1 : 0) +
      (state.api.condition ? 1 : 0) +
      (state.api.minPrice ? 1 : 0) +
      (state.api.maxPrice ? 1 : 0);

    const btn = $('dp-filter-toggle');
    if (btn) {
      setHTML(btn, count > 0
        ? `${ICONS.sliders}<span class="dp-hide-xxs">Filtre</span> <span class="dp-filter-badge">${count}</span>`
        : `${ICONS.sliders}<span class="dp-hide-xxs">Filtre</span>`);
    }
  }

  function render(state, opts = {}) {
    const { preserveScroll = false, appendOnly = false } = opts;
    updateFavsButton(state);
    updateFilterBadge(state);
    const filtered = SDS.analyzer.filterAndSortItems(state.items, state.local, state.savedMap, state.blockedSellers);
    const realDiscCount = state.items.filter(p => p._isRealDiscount).length;

    setHTML($('dp-stats'), `
      <span class="dp-stat-item">Taranan <b>${state.items.length}</b>${state.totalCount ? ` / ${state.totalCount.toLocaleString('tr-TR')}+` : ''}</span>
      <span class="dp-stat-sep">·</span>
      <span class="dp-stat-item">Gösterilen <b>${filtered.length}</b></span>
      <span class="dp-stat-sep">·</span>
      <span class="dp-stat-item">Gerçek İndirim <b>${realDiscCount}</b></span>
      <span class="dp-stat-sep">·</span>
      <span class="dp-stat-item">Sayfa <b>${state.nextPage}</b>${state.totalPages ? '/' + state.totalPages : ''}</span>
    `);

    const grid = $('dp-grid');
    const wrap = $('dp-grid-wrap');
    const prevScrollTop = wrap ? wrap.scrollTop : 0;
    const prevRendered = renderedCount;
    const prevFiltered = currentFiltered;
    const expectedClass = state.viewMode === 'table' ? 'dp-table-wrap' : 'dp-grid';

    if (
      appendOnly &&
      prevRendered > 0 &&
      grid.className === expectedClass &&
      isSamePrefix(prevFiltered, filtered, prevRendered)
    ) {
      const wasAllRendered = prevRendered >= prevFiltered.length;
      currentFiltered = filtered;
      if (wasAllRendered && renderedCount < currentFiltered.length) {
        appendNextChunk(state, CHUNK_SIZE);
      }
      ensureObserver(state);
      return;
    }

    currentFiltered = filtered;
    renderedCount = 0;
    grid.replaceChildren();

    if (!filtered.length) {
      grid.className = 'dp-grid';
      let emptyMsg = 'Başlamak için yukarıdan arama yapın veya "Tara (300)" butonunu kullanın.';
      if (state.local.onlySaved) {
        emptyMsg = state.savedMap.size === 0
          ? 'Henüz kaydedilmiş favori ilan bulunmuyor.<br/><span style="font-size:12px;display:inline-block;margin-top:6px;color:#9ca3af;">İlan kartlarının sağ üstündeki yer imi ikonuna tıklayarak ilanları buraya kaydedebilir ve fiyat düşüşlerini takip edebilirsiniz.</span>'
          : `Kayıtlı <b>${state.savedMap.size}</b> favori ilanınız mevcut ancak seçili diğer filtrelere uymuyor. "Filtreleri Sıfırla" ile tümünü görebilirsiniz.`;
      } else if (state.items.length) {
        emptyMsg = 'Seçili filtrelere uygun ilan bulunamadı. Daha fazla ürün tarayabilir veya filtreleri gevşetebilirsiniz.';
      }
      setHTML(grid, `<div style="grid-column:1/-1;text-align:center;padding:56px 16px;color:#6b7280;line-height:1.5;font-size:13px;">${emptyMsg}</div>`);
      return;
    }

    if (state.viewMode === 'table') {
      grid.className = 'dp-table-wrap';
      setHTML(grid, `
        <table class="dp-table">
          <thead>
            <tr>
              <th>Görsel</th><th>Ürün</th><th>Fiyat</th><th>İndirim</th><th>Piyasa Altı</th><th>Etkileşim</th><th>Satıcı</th><th>İşlem</th>
            </tr>
          </thead>
          <tbody id="dp-tbody"></tbody>
        </table>
      `);
    } else {
      grid.className = 'dp-grid';
    }

    if (preserveScroll || appendOnly) {
      const delta = Math.max(0, filtered.length - prevFiltered.length);
      const targetCount = Math.max(CHUNK_SIZE, prevRendered + (appendOnly ? Math.min(delta, CHUNK_SIZE) : 0));
      appendNextChunk(state, targetCount);
      if (wrap) wrap.scrollTop = prevScrollTop;
    } else {
      appendNextChunk(state, CHUNK_SIZE);
      if (wrap) wrap.scrollTop = 0;
    }
    ensureObserver(state);
  }

  function getModalImages(p) {
    if (!p) return [];
    return (p.images?.length ? p.images.map(i => i.path) : [p._thumb]).filter(Boolean);
  }

  function renderLightbox(state) {
    const p = state.modalItem;
    const lb = $('dp-lightbox');
    if (!p || !lb || !lb.classList.contains('open')) return;
    const imgs = getModalImages(p);
    const activeImg = imgs[state.modalImgIdx] || imgs[0] || '';
    const imgEl = $('dp-lb-img');
    if (imgEl) {
      imgEl.src = activeImg;
      imgEl.classList.toggle('zoomed', Boolean(state.lightboxZoomed));
    }
    const cap = $('dp-lb-caption');
    if (cap) {
      cap.textContent = `${state.modalImgIdx + 1} / ${imgs.length} · Yakınlaştırmak için görsele dokunun`;
    }
    lb.querySelectorAll('[data-lbnav]').forEach(btn => {
      btn.style.display = imgs.length > 1 ? 'flex' : 'none';
    });
  }

  function openLightbox(state) {
    if (!state.modalItem) return;
    state.lightboxZoomed = false;
    $('dp-lightbox')?.classList.add('open');
    renderLightbox(state);
  }

  function closeLightbox(state) {
    state.lightboxZoomed = false;
    $('dp-lightbox')?.classList.remove('open');
  }

  function renderModal(state) {
    const p = state.modalItem;
    if (!p) return;
    const { esc, formatTL } = SDS.analyzer;
    const imgs = getModalImages(p);
    const activeImg = imgs[state.modalImgIdx] || imgs[0] || '';
    const modalIdx = currentFiltered.findIndex(x => x.id === p.id);
    const colorsText = (p._colors?.length ? p._colors : (p.color?.title ? [p.color.title] : [])).join(', ');
    const feedbackCount = p.owner?.feedback?.feedbackCount;
    const isSaved = state.savedMap.has(p.id);
    const hasSaleColor = p._discountPct > 0 && p._isRealDiscount;

    setHTML($('dp-modal'), `
      <div class="dp-modal-left">
        <div class="dp-modal-main-img" id="dp-modal-img-wrap">
          <img src="${esc(activeImg)}" alt="" id="dp-modal-hero" title="Tam ekran büyütmek için tıklayın" />
          ${imgs.length > 1 ? `
            <button class="dp-img-nav dp-nav-prev" data-mnav="-1" title="Önceki Fotoğraf">‹</button>
            <button class="dp-img-nav dp-nav-next" data-mnav="1" title="Sonraki Fotoğraf">›</button>
            <span class="dp-img-counter">${state.modalImgIdx + 1} / ${imgs.length}</span>
          ` : ''}
          <button class="dp-img-zoom-pill" id="dp-m-zoom" title="Tam Ekran Büyüt">${ICONS.expand}<span>Büyüt</span></button>
          <button class="dp-img-floating-close dp-mobile-only" data-mclose="1" title="Kapat">${ICONS.close}</button>
        </div>
        ${imgs.length > 1 ? `
          <div class="dp-modal-thumbs">
            ${imgs.map((src, idx) => `<img src="${esc(src)}" class="${idx === state.modalImgIdx ? 'active' : ''}" data-mimg="${idx}" />`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="dp-modal-right">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div style="font-size:11px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">
              ${esc(p.brand?.title || 'Markasız')}${colorsText ? ' · ' + esc(colorsText) : ''}${p.size?.title ? ' · ' + esc(p.size.title) : ''}
            </div>
            <h2 style="margin:4px 0 0;font-size:17px;font-weight:600;color:#111827;line-height:1.35;letter-spacing:-0.015em;">${esc(p.title)}</h2>
          </div>
          <button id="dp-m-close" class="dp-btn dp-hide-xs" style="padding:6px 9px;">${ICONS.close}</button>
        </div>

        <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-variant-numeric:tabular-nums;">
          <span style="font-size:22px;font-weight:700;letter-spacing:-0.02em;color:${hasSaleColor ? '#b91c1c' : '#111827'};">${formatTL(p._finalPrice)}</span>
          ${p._discountPct > 0 ? `<span style="font-size:14px;color:#9ca3af;text-decoration:line-through;">${formatTL(p._basePrice)}</span>` : ''}
          ${p._discountPct > 0 ? `<span class="dp-badge ${p._isRealDiscount ? 'dp-b-sale' : 'dp-b-subtle'}">-%${p._discountPct}</span>` : ''}
          ${p._promoLabel ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
        </div>

        <div class="dp-metrics" style="padding:8px 10px;background:#fafafa;border:1px solid #e5e7eb;border-radius:8px;margin-top:0;">
          <span>${ICONS.heart} ${p._likes} beğeni</span>
          <span>${ICONS.bag} ${p._baskets} sepet</span>
          <span>${ICONS.eye} ${p._views} görüntülenme</span>
          <span>${ICONS.msg} ${p._bids} teklif</span>
        </div>

        <div style="font-size:12px;color:#4b5563;line-height:1.6;">
          <b style="color:#111827;">Durum:</b> ${esc(CONDITIONS[p.condition] || p.condition || '-')} ·
          <b style="color:#111827;">Kargo:</b> ${p._freeShip ? 'Ücretsiz (Satıcı Öder)' : 'Alıcı Öder'}<br/>
          <b style="color:#111827;">Satıcı:</b> @${esc(p.owner?.nickname || '-')}${p._score ? ` (${p._score})` : ''}${feedbackCount ? ` · ${feedbackCount} değerlendirme` : ''}
          ${p._lastActive ? ` · <span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}">Son aktif: ${esc(p._lastActive)}</span>` : ''}
          ${p.createdDate ? ` · <b style="color:#111827;">Yüklenme:</b> ${esc(p.createdDate)}` : ''}
        </div>

        <div class="dp-modal-desc">${esc(p.description || 'Açıklama belirtilmemiş.')}</div>
        <div id="dp-modal-extra"></div>

        ${SDS.qrcode ? `<div class="dp-qr-box dp-hide-xs">
          <div>${SDS.qrcode.toSVG(p._url.length > 100 ? `https://dolap.com/urun/${p.id}` : p._url, 76)}</div>
          <div><b style="color:#111827;">Mobil Uygulamada Aç</b><br/>QR kodu telefon kamerasıyla okutarak ilanı doğrudan uygulamada görüntüleyebilirsiniz.</div>
        </div>` : ''}

        <div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;">
          <a href="${esc(p._url)}" target="_blank" rel="noopener" class="dp-btn dp-btn-primary" style="flex:1;text-decoration:none;">Dolap'ta Aç ${ICONS.ext}</a>
          <button id="dp-m-save" class="dp-btn ${isSaved ? 'dp-favs-active' : ''}" title="Favorilere Kaydet">${isSaved ? ICONS.bookmarkFill : ICONS.bookmark}</button>
          <button id="dp-m-share" class="dp-btn" title="Paylaş veya Bağlantıyı Kopyala">${ICONS.share}</button>
        </div>
        ${modalIdx >= 0 && currentFiltered.length > 1 ? `
          <div class="dp-modal-item-nav">
            <button class="dp-btn" data-mitem-nav="-1" ${modalIdx === 0 ? 'disabled' : ''}>← Önceki</button>
            <span>${modalIdx + 1} / ${currentFiltered.length}</span>
            <button class="dp-btn" data-mitem-nav="1" ${modalIdx >= currentFiltered.length - 1 ? 'disabled' : ''}>Sonraki →</button>
          </div>
        ` : ''}
      </div>
    `);
    renderModalExtra(p);
    renderLightbox(state);
  }

  function renderModalExtra(p) {
    const container = $('dp-modal-extra');
    if (!container || !p) return;
    const { esc } = SDS.analyzer;
    const d = p._detail;

    if (p._detailLoading && !d) {
      setHTML(container, `<div class="dp-detail-loading">Ürün özellikleri yükleniyor...</div>`);
      return;
    }
    if (!d) {
      container.replaceChildren();
      return;
    }

    const attrs = Array.isArray(d.categoryAttributes) ? d.categoryAttributes.filter(a => a?.name && a?.value) : [];
    const badges = Array.isArray(d.sellerBadges) ? d.sellerBadges : (Array.isArray(p.sellerBadges) ? p.sellerBadges : []);
    const feedbacks = Array.isArray(d.owner?.feedback?.sellerFeedbacks) ? d.owner.feedback.sellerFeedbacks : [];
    const delivery = d.shipmentDeliveryDate || '';
    const ctaText = d.ctaSubInfo?.text || '';

    const parts = [];
    if (delivery || ctaText || p._hasApprovedBid) {
      parts.push(`<div class="dp-detail-pills">
        ${ctaText ? `<span class="dp-pill dp-pill-dark">${esc(ctaText)}</span>` : ''}
        ${delivery ? `<span class="dp-pill">${esc(delivery)}</span>` : ''}
        ${p._hasApprovedBid ? `<span class="dp-pill">İndirimli Teklif Onaylamış</span>` : ''}
      </div>`);
    }

    if (attrs.length) {
      parts.push(`<div class="dp-attr-grid">
        ${attrs.map(a => `<div class="dp-attr-item"><span>${esc(a.name)}</span><b>${esc(a.value)}</b></div>`).join('')}
      </div>`);
    }

    if (badges.length) {
      parts.push(`<div class="dp-detail-pills">
        ${badges.map(b => `<span class="dp-pill">${esc(b.name)}</span>`).join('')}
      </div>`);
    }

    if (feedbacks.length) {
      parts.push(`<details class="dp-feedback-box">
        <summary>Satıcı Değerlendirmeleri (${feedbacks.length})</summary>
        <div class="dp-feedback-list">
          ${feedbacks.slice(0, 8).map(fb => {
            const text = typeof fb === 'string' ? fb : (fb.comment || fb.text || fb.feedbackText || '');
            const rating = fb.rate || fb.rating || '';
            const author = fb.memberName || fb.nickname || '';
            return `<div class="dp-feedback-row">${rating ? `<b>${esc(rating)}/5</b> · ` : ''}${author ? `<span style="color:#6b7280;">@${esc(author)}:</span> ` : ''}${esc(text || '')}</div>`;
          }).join('')}
        </div>
      </details>`);
    }

    setHTML(container, parts.join(''));
  }

  function renderAutocomplete(suggestions) {
    const list = $('dp-ac-list');
    if (!list) return;
    if (!Array.isArray(suggestions) || !suggestions.length) {
      list.classList.remove('open');
      list.replaceChildren();
      return;
    }
    const { esc } = SDS.analyzer;
    const typeLabels = { BRAND: 'Marka', BRAND_AND_CATEGORY: 'Kategori', MEMBER: 'Satıcı' };
    setHTML(list, suggestions.slice(0, 8).map(s => {
      const val = s.keyword || s.title || s.name || s.nickname || '';
      const label = s.title || s.keyword || s.name || s.nickname || '';
      const sub = s.subText || typeLabels[s.type] || '';
      return `<button type="button" class="dp-ac-item" data-ac="${esc(val)}">
        <span>${esc(label)}</span>
        ${sub ? `<small>${esc(sub)}</small>` : ''}
      </button>`;
    }).join(''));
    list.classList.add('open');
  }

  function openModal(state, id) {
    const item = state.items.find(x => x.id === id) || state.savedMap.get(id);
    if (!item) return;
    state.modalItem = item;
    state.modalImgIdx = 0;
    renderModal(state);
    $('dp-modal-bg').classList.add('open');
  }

  function closeModal(state) {
    closeLightbox(state);
    $('dp-modal-bg').classList.remove('open');
    state.modalItem = null;
  }

  function getFilteredList() {
    return currentFiltered;
  }

  SDS.ui = {
    ICONS,
    setHTML,
    buildShell,
    render,
    updateFavsButton,
    updateDynamicFacets,
    getFilteredList,
    getModalImages,
    openModal,
    renderModal,
    renderModalExtra,
    renderAutocomplete,
    closeModal,
    openLightbox,
    renderLightbox,
    closeLightbox
  };
})();

(() => {
  'use strict';

  const SDS = window.__SDS;
  if (!SDS || !SDS.storage || !SDS.analyzer || !SDS.api || !SDS.ui) {
    console.error('[Secondhand Deal Scanner] Required modules failed to load.');
    return;
  }

  const $ = (id) => document.getElementById(id);

  const state = {
    open: false,
    viewMode: 'grid',
    watchTimer: null,
    items: [],
    seenIds: new Set(),
    savedMap: SDS.storage.loadSavedMap(),
    blockedSellers: SDS.storage.loadBlockedSellers(),
    savedSearches: SDS.storage.loadSavedSearches(),
    nextPage: 0,
    totalCount: 0,
    totalPages: 0,
    hasMore: true,
    scanning: false,
    stopRequested: false,
    modalItem: null,
    modalImgIdx: 0,
    api: {
      text: new URLSearchParams(location.search).get('text') || '',
      order: 'SUITABLE',
      categoryId: '',
      condition: '',
      minPrice: '',
      maxPrice: ''
    },
    local: {
      minDiscount: 0,
      onlyRealDiscount: false,
      onlyDiscounted: false,
      onlyFlash: false,
      onlyCoupon: false,
      onlyMinPriceBadge: false,
      onlyFreeShip: false,
      onlyBiddable: false,
      hideBoosted: false,
      hideDefected: false,
      hideSuspicious: false,
      hideInactive: false,
      onlyTrustedSeller: false,
      onlyVerifiedOrVideo: false,
      onlySaved: false,
      brand: '',
      color: '',
      size: '',
      keyword: '',
      exclude: '',
      sort: 'API'
    }
  };

  const { fab, root } = SDS.ui.buildShell(state);

  const CURRENT_VERSION = window.__SDS_VERSION ||
    (typeof chrome !== 'undefined' && chrome?.runtime?.getManifest?.()?.version) ||
    '1.9.0';
  const verBadge = $('dp-ver-badge');
  if (verBadge) verBadge.textContent = `v${CURRENT_VERSION}`;

  let detectedRemoteVersion = '';

  function showUpdateAvailable(remoteVer) {
    detectedRemoteVersion = remoteVer;
    const btn = $('dp-update-btn');
    if (btn) {
      btn.textContent = `v${remoteVer} Güncelle`;
      btn.style.display = 'inline-flex';
    }
    if (!fab.querySelector('.dp-fab-dot')) {
      SDS.ui.setHTML(fab, `${SDS.ui.ICONS.radar}<span>Fırsat Tarayıcı</span><span class="dp-fab-dot"></span>`);
    }
  }

  async function checkForUpdate() {
    try {
      // Official browser stores (AMO, Edge, Opera) manage updates automatically
      if (typeof chrome !== 'undefined' && chrome?.runtime?.getManifest?.()?.update_url) {
        return;
      }
      const CACHE_KEY = 'sds_update_check_v1';
      const TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && cached.ts && (Date.now() - cached.ts < TTL_MS) && cached.version) {
        if (SDS.analyzer.isNewerVersion(CURRENT_VERSION, cached.version)) {
          showUpdateAvailable(cached.version);
        }
        return;
      }

      const res = await fetch('https://raw.githubusercontent.com/egemensaygin/secondhand-deal-scanner/main/manifest.json', {
        credentials: 'omit',
        cache: 'no-store'
      });
      if (!res.ok) return;
      const data = await res.json();
      const remoteVer = String(data?.version || '').trim();
      if (!remoteVer) return;

      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), version: remoteVer }));
      if (SDS.analyzer.isNewerVersion(CURRENT_VERSION, remoteVer)) {
        showUpdateAvailable(remoteVer);
      }
    } catch (_) {
      // Silent fallback if offline or blocked by CSP
    }
  }

  // Keep UI mounted if site scripts/hydration remove it
  setInterval(() => {
    if (!document.getElementById('dp-fab')) document.documentElement.appendChild(fab);
    if (!document.getElementById('dp-root')) document.documentElement.appendChild(root);
  }, 800);

  function setMobileSidebar(open) {
    $('dp-sidebar')?.classList.toggle('open', open);
    $('dp-sidebar-backdrop')?.classList.toggle('open', open);
  }

  let progressClearTimer = null;

  function setScanningUI(active, msg = '') {
    state.scanning = active;
    if (progressClearTimer) {
      clearTimeout(progressClearTimer);
      progressClearTimer = null;
    }
    document.querySelector('.dp-statusbar')?.classList.toggle('is-scanning', active);
    $('dp-stop-btn').style.display = active ? 'inline-block' : 'none';
    ['dp-search-btn', 'dp-scan5-btn', 'dp-scan25-btn', 'dp-slice-btn', 'dp-apply-api', 'dp-more1', 'dp-more5', 'dp-more15']
      .forEach(id => { $(id).disabled = active; });
    $('dp-progress').textContent = msg;
    if (!active && msg && !msg.startsWith('Hata') && !msg.startsWith('Hız limiti')) {
      progressClearTimer = setTimeout(() => {
        if (!state.scanning && !state.watchTimer && window.innerWidth <= 768) {
          $('dp-progress').textContent = '';
        }
      }, 2400);
    }
  }

  let activeScanToken = 0;

  async function loadPages(count, reset = false) {
    if (state.scanning && !reset) return;
    const scanToken = ++activeScanToken;

    if (reset) {
      if (state.local.onlySaved) {
        state.local.onlySaved = false;
        const savedChk = $('dp-f-saved');
        if (savedChk) savedChk.checked = false;
      }
      state.items = [];
      state.seenIds.clear();
      state.nextPage = 0;
      state.hasMore = true;
      state.totalCount = 0;
      state.totalPages = 0;
      $('dp-grid-wrap').scrollTop = 0;
    }

    if (!state.hasMore) {
      $('dp-progress').textContent = 'Bu sorguda daha fazla sayfa kalmadı.';
      return;
    }

    state.stopRequested = false;
    setScanningUI(true, 'Tarama başlatılıyor...');

    try {
      for (let i = 0; i < count; i++) {
        if (state.stopRequested || !state.hasMore || scanToken !== activeScanToken) break;
        const page = state.nextPage;
        $('dp-progress').textContent = `Sayfa ${page + 1} çekiliyor... (${state.items.length} ürün)`;

        const data = await SDS.api.fetchPage(state.api, page, (attempt, maxRetries, waitMs) => {
          if (scanToken === activeScanToken) {
            $('dp-progress').textContent = `Hız limiti (429): ${Math.round(waitMs / 1000)}sn bekleniyor... (${attempt}/${maxRetries})`;
          }
        });
        if (scanToken !== activeScanToken) return;

        const products = Array.isArray(data?.products) ? data.products : [];
        const pageInfo = data?.pageInfo || {};

        if (pageInfo.totalCount) state.totalCount = pageInfo.totalCount;
        if (pageInfo.totalPages) state.totalPages = pageInfo.totalPages;

        for (const raw of products) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            const enriched = SDS.analyzer.enrichProduct(raw);
            const saved = state.savedMap.get(raw.id);
            if (saved && saved._finalPrice && enriched._finalPrice < saved._finalPrice) {
              enriched._priceDroppedFrom = saved._finalPrice;
            }
            state.items.push(enriched);
          }
        }

        state.nextPage = page + 1;
        state.hasMore = pageInfo.hasNext !== false && products.length > 0;

        SDS.analyzer.computeDealScores(state.items);
        SDS.ui.updateDynamicFacets(state);
        SDS.ui.render(state, { appendOnly: !reset || i > 0 });

        if (i < count - 1 && state.hasMore && !state.stopRequested && scanToken === activeScanToken) {
          await SDS.api.sleep(320);
        }
      }

      if (scanToken === activeScanToken) {
        $('dp-progress').textContent = state.stopRequested
          ? `Durduruldu. Toplam ${state.items.length} ürün.`
          : `Tamamlandı. Toplam ${state.items.length} ürün yüklendi.`;
      }
    } catch (err) {
      if (scanToken === activeScanToken) {
        $('dp-progress').textContent = err.message === 'RATE_LIMIT'
          ? 'Hız limiti (429) aşıldı. Birkaç saniye bekleyip "+200 Ürün" ile devam edebilirsin.'
          : `Hata: ${err.message}`;
      }
    } finally {
      if (scanToken === activeScanToken) {
        setScanningUI(false, $('dp-progress').textContent);
      }
    }
  }

  async function loadSlicedScan() {
    const scanToken = ++activeScanToken;
    syncApiInputs();
    if (state.local.onlySaved) {
      state.local.onlySaved = false;
      const savedChk = $('dp-f-saved');
      if (savedChk) savedChk.checked = false;
    }
    state.items = [];
    state.seenIds.clear();
    state.nextPage = 0;
    state.hasMore = false;
    $('dp-grid-wrap').scrollTop = 0;
    state.stopRequested = false;

    const slices = [
      ['0', '250'],
      ['250', '500'],
      ['500', '1000'],
      ['1000', '2500'],
      ['2500', '']
    ];

    setScanningUI(true, 'Fiyat dilimli tarama başlatılıyor...');
    let firstSliceBatch = true;
    try {
      for (const [minP, maxP] of slices) {
        if (state.stopRequested || scanToken !== activeScanToken) break;
        const sliceApi = { ...state.api, minPrice: minP, maxPrice: maxP };
        for (let page = 0; page < 4; page++) {
          if (state.stopRequested || scanToken !== activeScanToken) break;
          $('dp-progress').textContent = `Dilim ${minP}-${maxP || '∞'} TL (Sayfa ${page + 1}/4)... (${state.items.length} ürün)`;
          const data = await SDS.api.fetchPage(sliceApi, page, (attempt, maxRetries, waitMs) => {
            if (scanToken === activeScanToken) {
              $('dp-progress').textContent = `Hız limiti (429): ${Math.round(waitMs / 1000)}sn bekleniyor... (${attempt}/${maxRetries})`;
            }
          });
          if (scanToken !== activeScanToken) return;
          const products = Array.isArray(data?.products) ? data.products : [];
          for (const raw of products) {
            if (!state.seenIds.has(raw.id)) {
              state.seenIds.add(raw.id);
              const enriched = SDS.analyzer.enrichProduct(raw);
              const saved = state.savedMap.get(raw.id);
              if (saved && saved._finalPrice && enriched._finalPrice < saved._finalPrice) {
                enriched._priceDroppedFrom = saved._finalPrice;
              }
              state.items.push(enriched);
            }
          }
          SDS.analyzer.computeDealScores(state.items);
          SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state, { appendOnly: !firstSliceBatch });
          firstSliceBatch = false;
          if (data?.pageInfo?.hasNext === false || !products.length) break;
          await SDS.api.sleep(320);
        }
      }
      if (scanToken === activeScanToken) {
        $('dp-progress').textContent = `Dilimli tarama tamamlandı. Toplam ${state.items.length} benzersiz ürün.`;
      }
    } catch (err) {
      if (scanToken === activeScanToken) {
        $('dp-progress').textContent = `Hata: ${err.message}`;
      }
    } finally {
      if (scanToken === activeScanToken) {
        setScanningUI(false, $('dp-progress').textContent);
      }
    }
  }

  function toggleSave(id) {
    const nowSaved = !state.savedMap.has(id);
    if (!nowSaved) {
      state.savedMap.delete(id);
    } else {
      const item = state.items.find(x => x.id === id) || (state.modalItem?.id === id ? state.modalItem : null);
      if (item) {
        state.savedMap.set(id, SDS.storage.compactItemForArchive(item));
      }
    }
    SDS.storage.saveSavedMap(state.savedMap);
    SDS.ui.updateFavsButton(state);

    if (state.local.onlySaved) {
      SDS.ui.render(state, { preserveScroll: true });
    } else {
      document.querySelectorAll(`[data-save="${id}"]`).forEach(btn => {
        btn.classList.toggle('saved', nowSaved);
        btn.classList.toggle('dp-favs-active', nowSaved && !btn.classList.contains('dp-save-btn'));
        SDS.ui.setHTML(btn, nowSaved ? SDS.ui.ICONS.bookmarkFill : SDS.ui.ICONS.bookmark);
      });
    }
    if (state.modalItem?.id === id) SDS.ui.renderModal(state);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.documentElement.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function exportCSV() {
    const rows = SDS.analyzer.filterAndSortItems(state.items, state.local, state.savedMap, state.blockedSellers);
    const headers = ['ID', 'Marka', 'Başlık', 'Fiyat', 'EskiFiyat', 'İndirim%', 'Gerçekİndirim', 'Etiket', 'Durum', 'Beğeni', 'Sepet', 'Görüntülenme', 'Satıcı', 'Link'];
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...rows.map(p => [
        p.id,
        p.brand?.title || '',
        p.title,
        p._finalPrice,
        p._basePrice,
        p._discountPct,
        p._isRealDiscount ? 'Evet' : 'Hayır',
        p._promoLabel,
        p.condition,
        p._likes,
        p._baskets,
        p._views,
        p.owner?.nickname || '',
        p._url
      ].map(csvEscape).join(','))
    ];
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `deal-scanner-${Date.now()}.csv`);
  }

  function syncApiInputs() {
    state.api.text = $('dp-q').value;
    state.api.order = $('dp-order').value;
    state.api.categoryId = $('dp-cat').value;
    state.api.condition = $('dp-cond').value;
    state.api.minPrice = $('dp-minp').value.trim();
    state.api.maxPrice = $('dp-maxp').value.trim();
  }

  function syncLocalInputs() {
    state.local.minDiscount = Number($('dp-mindisc').value);
    $('dp-mindisc-val').textContent = `%${state.local.minDiscount}`;
    state.local.onlyRealDiscount = $('dp-f-realdisc').checked;
    state.local.onlyDiscounted = $('dp-f-disc').checked;
    state.local.onlyFlash = $('dp-f-flash').checked;
    state.local.onlyCoupon = $('dp-f-coupon').checked;
    state.local.onlyMinPriceBadge = $('dp-f-minprice').checked;
    state.local.onlyFreeShip = $('dp-f-freeship').checked;
    state.local.onlyBiddable = $('dp-f-bid').checked;
    state.local.hideBoosted = $('dp-f-noboost').checked;
    state.local.hideDefected = $('dp-f-nodefect').checked;
    state.local.hideSuspicious = $('dp-f-nosuspicious').checked;
    state.local.hideInactive = $('dp-f-noinactive').checked;
    state.local.onlyTrustedSeller = $('dp-f-trusted').checked;
    state.local.onlyVerifiedOrVideo = $('dp-f-verified').checked;
    state.local.onlySaved = $('dp-f-saved').checked;
    state.local.brand = $('dp-f-brand').value;
    state.local.color = $('dp-f-color').value;
    state.local.size = $('dp-f-size').value;
    state.local.keyword = $('dp-kw').value;
    state.local.exclude = $('dp-ex').value;
    state.local.sort = $('dp-local-sort').value;
    SDS.ui.render(state);
  }

  // SPA URL Takibi
  let lastHref = location.href;
  function syncFromUrlIfChanged() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    const newText = new URLSearchParams(location.search).get('text') || '';
    if (newText && newText !== state.api.text) {
      state.api.text = newText;
      const qEl = $('dp-q');
      if (qEl) qEl.value = newText;
    }
  }
  window.addEventListener('popstate', syncFromUrlIfChanged);
  setInterval(syncFromUrlIfChanged, 1000);

  // Olay Dinleyicileri
  fab.addEventListener('click', () => {
    state.open = !state.open;
    root.classList.toggle('open', state.open);
    if (state.open) {
      checkForUpdate();
      if (state.items.length === 0) {
        loadPages(3, true);
      }
    }
  });

  $('dp-update-btn').addEventListener('click', () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const greasyUrl = 'https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial';
    const releaseUrl = 'https://github.com/egemensaygin/secondhand-deal-scanner/releases/latest';

    if (isIOS) {
      const openPage = confirm(
        `Yeni sürüm (v${detectedRemoteVersion}) mevcut. (Kurulu: v${CURRENT_VERSION})\n\n` +
        `iOS Safari'de güncellemek için:\n` +
        `1) Adres çubuğundaki aA / Uzantılar menüsünden Userscripts'i açıp bulut indirme ikonuna dokunabilirsiniz,\n` +
        `2) Veya Tamam'a basarak Greasy Fork sayfasını açabilirsiniz.`
      );
      if (openPage) window.open(greasyUrl, '_blank', 'noopener');
      return;
    }

    const targetUrl = window.__SDS_USERSCRIPT ? greasyUrl : releaseUrl;
    window.open(targetUrl, '_blank', 'noopener');
  });

  setTimeout(checkForUpdate, 2500);

  $('dp-close-btn').addEventListener('click', () => {
    setMobileSidebar(false);
    state.open = false;
    root.classList.remove('open');
  });

  $('dp-favs-btn').addEventListener('click', () => {
    state.local.onlySaved = !state.local.onlySaved;
    const savedChk = $('dp-f-saved');
    if (savedChk) savedChk.checked = state.local.onlySaved;
    setMobileSidebar(false);
    SDS.ui.render(state);
  });

  $('dp-scroll-top').addEventListener('click', () => {
    $('dp-grid-wrap')?.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('dp-expand-top').addEventListener('click', () => {
    root.classList.remove('dp-compact');
    $('dp-q')?.focus();
  });

  // Auto-collapse top header on mobile downward scroll to maximize listing area
  let lastGridScrollY = 0;
  let compactLockUntil = 0;
  $('dp-grid-wrap').addEventListener('scroll', (e) => {
    const y = Math.max(0, e.target.scrollTop);
    $('dp-scroll-top')?.classList.toggle('visible', y > 360);
    if (window.innerWidth > 768) return;
    const now = Date.now();
    if (now < compactLockUntil) {
      lastGridScrollY = y;
      return;
    }
    const dy = y - lastGridScrollY;
    lastGridScrollY = y;
    const isCompact = root.classList.contains('dp-compact');
    if (y < 24 && isCompact) {
      root.classList.remove('dp-compact');
      compactLockUntil = now + 260;
    } else if (y > 56 && dy > 14 && !isCompact) {
      root.classList.add('dp-compact');
      compactLockUntil = now + 260;
    } else if (dy < -24 && isCompact) {
      root.classList.remove('dp-compact');
      compactLockUntil = now + 260;
    }
  }, { passive: true });

  $('dp-filter-toggle').addEventListener('click', () => {
    const isOpen = $('dp-sidebar')?.classList.contains('open');
    setMobileSidebar(!isOpen);
  });
  $('dp-sidebar-close').addEventListener('click', () => setMobileSidebar(false));
  $('dp-sidebar-backdrop').addEventListener('click', () => setMobileSidebar(false));

  $('dp-order').addEventListener('change', () => {
    if (state.local.sort !== 'API') {
      state.local.sort = 'API';
      const localSortEl = $('dp-local-sort');
      if (localSortEl) localSortEl.value = 'API';
    }
    syncApiInputs();
    loadPages(3, true);
  });

  ['dp-cat', 'dp-cond'].forEach(id => {
    $(id).addEventListener('change', () => {
      syncApiInputs();
      loadPages(3, true);
    });
  });

  ['dp-minp', 'dp-maxp'].forEach(id => {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        setMobileSidebar(false);
        syncApiInputs();
        loadPages(3, true);
      }
    });
  });

  $('dp-search-btn').addEventListener('click', () => { syncApiInputs(); loadPages(3, true); });
  $('dp-apply-api').addEventListener('click', () => { setMobileSidebar(false); syncApiInputs(); loadPages(3, true); });
  $('dp-scan5-btn').addEventListener('click', () => { syncApiInputs(); loadPages(15, true); });
  $('dp-scan25-btn').addEventListener('click', () => { syncApiInputs(); loadPages(50, true); });
  $('dp-slice-btn').addEventListener('click', loadSlicedScan);
  $('dp-more1').addEventListener('click', () => loadPages(3, false));
  $('dp-more5').addEventListener('click', () => loadPages(10, false));
  $('dp-more15').addEventListener('click', () => loadPages(25, false));
  $('dp-stop-btn').addEventListener('click', () => { state.stopRequested = true; });
  $('dp-csv-btn').addEventListener('click', exportCSV);

  $('dp-view-btn').addEventListener('click', () => {
    state.viewMode = state.viewMode === 'grid' ? 'table' : 'grid';
    SDS.ui.setHTML(
      $('dp-view-btn'),
      state.viewMode === 'grid'
        ? `${SDS.ui.ICONS.table}<span>Tablo</span>`
        : `${SDS.ui.ICONS.grid}<span>Kart</span>`
    );
    SDS.ui.render(state);
  });

  $('dp-watch-btn').addEventListener('click', async () => {
    const btn = $('dp-watch-btn');
    if (state.watchTimer) {
      clearInterval(state.watchTimer);
      state.watchTimer = null;
      btn.classList.remove('dp-btn-active');
      SDS.ui.setHTML(btn, `${SDS.ui.ICONS.bell}<span>Alarm</span>`);
      $('dp-progress').textContent = 'Canlı ilan alarmı durduruldu.';
      return;
    }

    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }

    syncApiInputs();
    btn.classList.add('dp-btn-active');
    SDS.ui.setHTML(btn, `${SDS.ui.ICONS.bell}<span>Alarm Açık</span>`);
    $('dp-progress').textContent = 'Canlı alarm aktif (60sn aralıkla kontrol ediliyor)...';

    state.watchTimer = setInterval(async () => {
      if (state.scanning) return;
      try {
        const watchApi = { ...state.api, order: 'NEWEST' };
        const data = await SDS.api.fetchPage(watchApi, 0);
        const products = Array.isArray(data?.products) ? data.products : [];
        let newCount = 0;
        const newlyAdded = [];
        for (const raw of products) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            const enriched = SDS.analyzer.enrichProduct(raw);
            state.items.unshift(enriched);
            newlyAdded.push(enriched);
            newCount++;
          }
        }
        if (newCount > 0) {
          SDS.analyzer.computeDealScores(state.items);
          SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state, { preserveScroll: true });
          $('dp-progress').textContent = `${newCount} yeni ilan eklendi.`;
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`${newCount} yeni ilan bulundu!`, {
              body: newlyAdded[0]?.title || 'Yeni ilanlar listeye eklendi.'
            });
          }
        }
      } catch (_) {
        // Ignore transient background poll errors
      }
    }, 60000);
  });

  let acTimer = null;
  $('dp-q').addEventListener('input', () => {
    clearTimeout(acTimer);
    const val = $('dp-q').value.trim();
    if (val.length < 2) {
      SDS.ui.renderAutocomplete([]);
      return;
    }
    acTimer = setTimeout(async () => {
      try {
        const list = await SDS.api.fetchAutocomplete(val);
        if ($('dp-q').value.trim() === val) {
          SDS.ui.renderAutocomplete(list);
        }
      } catch (_) {
        SDS.ui.renderAutocomplete([]);
      }
    }, 220);
  });

  $('dp-ac-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ac]');
    if (!btn) return;
    $('dp-q').value = btn.dataset.ac;
    SDS.ui.renderAutocomplete([]);
    syncApiInputs();
    loadPages(3, true);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dp-search-wrap')) {
      SDS.ui.renderAutocomplete([]);
    }
  });

  $('dp-q').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      SDS.ui.renderAutocomplete([]);
      syncApiInputs();
      loadPages(3, true);
    }
  });

  [
    'dp-mindisc', 'dp-f-realdisc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon',
    'dp-f-minprice', 'dp-f-freeship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect',
    'dp-f-nosuspicious', 'dp-f-noinactive', 'dp-f-trusted', 'dp-f-verified', 'dp-f-saved',
    'dp-f-brand', 'dp-f-color', 'dp-f-size', 'dp-kw', 'dp-ex', 'dp-local-sort'
  ].forEach(id => {
    $(id).addEventListener('input', syncLocalInputs);
    $(id).addEventListener('change', syncLocalInputs);
  });

  $('dp-reset-local').addEventListener('click', () => {
    $('dp-mindisc').value = 0;
    ['dp-f-realdisc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon', 'dp-f-minprice', 'dp-f-freeship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect', 'dp-f-nosuspicious', 'dp-f-noinactive', 'dp-f-trusted', 'dp-f-verified', 'dp-f-saved']
      .forEach(id => { $(id).checked = false; });
    ['dp-f-brand', 'dp-f-color', 'dp-f-size'].forEach(id => { $(id).value = ''; });
    $('dp-kw').value = '';
    $('dp-ex').value = '';
    $('dp-local-sort').value = 'API';
    syncLocalInputs();
  });

  $('dp-clear-blocked').addEventListener('click', () => {
    state.blockedSellers.clear();
    SDS.storage.saveBlockedSellers(state.blockedSellers);
    SDS.ui.updateDynamicFacets(state);
    SDS.ui.render(state);
  });

  $('dp-save-search-btn').addEventListener('click', () => {
    syncApiInputs();
    const defaultName = state.api.text.trim() || 'Filtreli Arama';
    const name = prompt('Kayıtlı arama adı:', defaultName);
    if (!name || !name.trim()) return;
    state.savedSearches.push({
      name: name.trim(),
      api: { ...state.api },
      local: { ...state.local }
    });
    SDS.storage.saveSavedSearches(state.savedSearches);
    SDS.ui.updateDynamicFacets(state);
  });

  $('dp-saved-searches').addEventListener('change', (e) => {
    const idx = e.target.value;
    if (idx === '') return;
    const preset = state.savedSearches[Number(idx)];
    if (!preset) return;
    Object.assign(state.api, preset.api);
    Object.assign(state.local, preset.local);
    $('dp-q').value = state.api.text || '';
    $('dp-order').value = state.api.order || 'SUITABLE';
    $('dp-cat').value = state.api.categoryId || '';
    $('dp-cond').value = state.api.condition || '';
    $('dp-minp').value = state.api.minPrice || '';
    $('dp-maxp').value = state.api.maxPrice || '';
    $('dp-mindisc').value = state.local.minDiscount || 0;
    $('dp-f-realdisc').checked = Boolean(state.local.onlyRealDiscount);
    $('dp-f-disc').checked = Boolean(state.local.onlyDiscounted);
    $('dp-f-flash').checked = Boolean(state.local.onlyFlash);
    $('dp-f-coupon').checked = Boolean(state.local.onlyCoupon);
    $('dp-f-minprice').checked = Boolean(state.local.onlyMinPriceBadge);
    $('dp-f-freeship').checked = Boolean(state.local.onlyFreeShip);
    $('dp-f-bid').checked = Boolean(state.local.onlyBiddable);
    $('dp-f-noboost').checked = Boolean(state.local.hideBoosted);
    $('dp-f-nodefect').checked = Boolean(state.local.hideDefected);
    $('dp-f-nosuspicious').checked = Boolean(state.local.hideSuspicious);
    $('dp-f-noinactive').checked = Boolean(state.local.hideInactive);
    $('dp-f-trusted').checked = Boolean(state.local.onlyTrustedSeller);
    $('dp-f-verified').checked = Boolean(state.local.onlyVerifiedOrVideo);
    $('dp-f-saved').checked = Boolean(state.local.onlySaved);
    $('dp-kw').value = state.local.keyword || '';
    $('dp-ex').value = state.local.exclude || '';
    $('dp-local-sort').value = state.local.sort || 'API';
    setMobileSidebar(false);
    loadPages(3, true);
  });

  $('dp-del-search-btn').addEventListener('click', () => {
    const sel = $('dp-saved-searches');
    if (sel.value === '') return;
    state.savedSearches.splice(Number(sel.value), 1);
    SDS.storage.saveSavedSearches(state.savedSearches);
    sel.value = '';
    SDS.ui.updateDynamicFacets(state);
  });

  $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    downloadBlob(blob, `deal-scanner-backup-${Date.now()}.json`);
  });

  $('dp-import-json').addEventListener('click', () => $('dp-import-file').click());

  $('dp-import-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      SDS.storage.importBackup(text);
      state.savedMap = SDS.storage.loadSavedMap();
      state.blockedSellers = SDS.storage.loadBlockedSellers();
      state.savedSearches = SDS.storage.loadSavedSearches();
      SDS.ui.updateDynamicFacets(state);
      SDS.ui.render(state);
      $('dp-progress').textContent = 'Yedek başarıyla geri yüklendi.';
    } catch (err) {
      $('dp-progress').textContent = `Yedek yükleme hatası: ${err.message}`;
    } finally {
      e.target.value = '';
    }
  });

  async function openProductModal(id) {
    SDS.ui.openModal(state, id);
    const item = state.modalItem;
    if (!item || item._detail || item._detailLoading) return;
    item._detailLoading = true;
    SDS.ui.renderModalExtra(item);
    try {
      const detail = await SDS.api.fetchProductDetail(item.id);
      item._detail = detail;
    } catch (_) {
      // Ignore transient detail fetch failures; base modal remains usable
    } finally {
      item._detailLoading = false;
      if (state.modalItem?.id === item.id) {
        SDS.ui.renderModalExtra(item);
      }
    }
  }

  $('dp-grid').addEventListener('click', (e) => {
    const blockBtn = e.target.closest('[data-block]');
    if (blockBtn) {
      e.stopPropagation();
      const nick = blockBtn.dataset.block.toLowerCase();
      state.blockedSellers.add(nick);
      SDS.storage.saveBlockedSellers(state.blockedSellers);
      SDS.ui.updateDynamicFacets(state);
      SDS.ui.render(state, { preserveScroll: true });
      return;
    }
    const saveBtn = e.target.closest('[data-save]');
    if (saveBtn) {
      e.stopPropagation();
      toggleSave(Number(saveBtn.dataset.save));
      return;
    }
    const openEl = e.target.closest('[data-open]');
    if (openEl) {
      openProductModal(Number(openEl.dataset.open));
    }
  });

  function stepModalImage(delta) {
    if (!state.modalItem) return;
    const imgs = SDS.ui.getModalImages(state.modalItem);
    if (imgs.length <= 1) return;
    state.modalImgIdx = (state.modalImgIdx + delta + imgs.length) % imgs.length;
    state.lightboxZoomed = false;
    SDS.ui.renderModal(state);
  }

  $('dp-modal-bg').addEventListener('click', (e) => {
    if (e.target.id === 'dp-modal-bg' || e.target.closest('#dp-m-close') || e.target.closest('[data-mclose]')) {
      SDS.ui.closeModal(state);
      return;
    }
    if (e.target.closest('#dp-m-save') && state.modalItem) {
      toggleSave(state.modalItem.id);
      return;
    }
    if (e.target.closest('#dp-m-share') && state.modalItem) {
      const p = state.modalItem;
      if (navigator.share) {
        navigator.share({ title: p.title, url: p._url }).catch(() => {});
      } else if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(p._url).then(() => {
          const btn = $('dp-m-share');
          if (btn) {
            SDS.ui.setHTML(btn, SDS.ui.ICONS.check);
            setTimeout(() => { if ($('dp-m-share')) SDS.ui.setHTML($('dp-m-share'), SDS.ui.ICONS.share); }, 1500);
          }
        }).catch(() => {});
      }
      return;
    }
    const itemNavBtn = e.target.closest('[data-mitem-nav]');
    if (itemNavBtn && state.modalItem) {
      const list = SDS.ui.getFilteredList();
      const idx = list.findIndex(x => x.id === state.modalItem.id);
      const next = list[idx + Number(itemNavBtn.dataset.mitemNav)];
      if (next) {
        openProductModal(next.id);
        $('dp-modal').scrollTop = 0;
      }
      return;
    }
    const navBtn = e.target.closest('[data-mnav]');
    if (navBtn) {
      e.stopPropagation();
      stepModalImage(Number(navBtn.dataset.mnav));
      return;
    }
    if (e.target.id === 'dp-modal-hero' || e.target.id === 'dp-m-zoom' || e.target.closest('#dp-m-zoom')) {
      SDS.ui.openLightbox(state);
      return;
    }
    const thumb = e.target.closest('[data-mimg]');
    if (thumb) {
      state.modalImgIdx = Number(thumb.dataset.mimg);
      SDS.ui.renderModal(state);
    }
  });

  $('dp-lightbox').addEventListener('click', (e) => {
    if (e.target.closest('#dp-lb-close') || e.target.id === 'dp-lb-stage' || e.target.id === 'dp-lightbox') {
      SDS.ui.closeLightbox(state);
      return;
    }
    const navBtn = e.target.closest('[data-lbnav]');
    if (navBtn) {
      e.stopPropagation();
      stepModalImage(Number(navBtn.dataset.lbnav));
      return;
    }
    if (e.target.id === 'dp-lb-img') {
      state.lightboxZoomed = !state.lightboxZoomed;
      SDS.ui.renderLightbox(state);
    }
  });

  // Touch swipe for modal & lightbox photos
  let swipeStartX = 0;
  let swipeStartY = 0;
  function attachSwipe(containerId) {
    const el = $(containerId);
    if (!el) return;
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (state.lightboxZoomed && containerId === 'dp-lightbox') return;
      if (!swipeStartX || !e.changedTouches.length) return;
      if (containerId === 'dp-modal' && !e.target.closest('.dp-modal-left')) return;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      swipeStartX = 0;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        stepModalImage(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }
  attachSwipe('dp-modal');
  attachSwipe('dp-lightbox');

  document.addEventListener('keydown', (e) => {
    if ($('dp-modal-bg').classList.contains('open') && state.modalItem) {
      if (e.key === 'ArrowRight') {
        stepModalImage(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        stepModalImage(-1);
        return;
      }
    }
    if (e.key === 'Escape') {
      if ($('dp-lightbox').classList.contains('open')) SDS.ui.closeLightbox(state);
      else if ($('dp-modal-bg').classList.contains('open')) SDS.ui.closeModal(state);
      else if ($('dp-sidebar')?.classList.contains('open')) setMobileSidebar(false);
      else if (state.open) { state.open = false; root.classList.remove('open'); }
    }
  });

  SDS.ui.updateFavsButton(state);
  SDS.ui.updateDynamicFacets(state);
})();
