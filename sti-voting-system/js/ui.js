/** Shared UI helpers (window.UI). Uses the existing Tailwind tokens/classes of the project. */
(function (g) {
  'use strict';
  var C = {
    inp: 'mt-2 min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring',
    flt: 'min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring',
    btn: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-md',
    btn2: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted',
    dng: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-destructive px-4 text-sm font-semibold text-destructive-foreground',
    card: 'rounded-2xl border border-border bg-card p-5 shadow-sm',
    th: 'px-5 py-3 font-medium', td: 'px-5 py-3 text-sm'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* Inline Lucide SVGs so icons always render offline / without Iconify CDN */
  var SVG = {
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'user-check': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    'chart-bar': '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 16v-5"/><path d="M12 16v-9"/><path d="M17 16V8"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'trash-2': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    vote: '<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z"/><path d="M22 19H2"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'circle-x': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'circle-alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'circle-help': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    'clipboard-check': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    'list-checks': '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    'circle-dot': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    edit: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>'
  };
  function icon(n, c) {
    var paths = SVG[n];
    if (paths) {
      return '<svg class="' + (c || 'text-lg') + '" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.125em;flex-shrink:0">' + paths + '</svg>';
    }
    /* Fallback to Iconify when an uncommon name is used */
    return '<iconify-icon class="' + (c || 'text-lg') + '" icon="lucide:' + n + '"></iconify-icon>';
  }

  function toast(msg, type) {
    var t = document.getElementById('sti-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'sti-toast';
      t.style.cssText = 'position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;display:flex;align-items:center;gap:.5rem;padding:.5rem .75rem;font-size:.875rem;font-weight:500;transition:opacity .3s,transform .3s;max-width:24rem;background:transparent;box-shadow:none;border:none;transform:translateY(0)';
      document.body.appendChild(t);
    }
    var isErr = type === 'error';
    var fg = isErr ? '#DC2626' : type === 'success' ? '#16A34A' : '#2563EB';
    var ic = isErr ? 'circle-x' : type === 'success' ? 'circle-check' : 'info';
    t.style.background = 'transparent';
    t.style.boxShadow = 'none';
    t.innerHTML = '<span style="font-size:1.25rem;color:' + fg + ';flex-shrink:0;display:inline-flex">' + icon(ic) + '</span><span style="line-height:1.35;color:#142D43">' + esc(msg) + '</span>';
    t.style.opacity = '1'; t.style.transform = 'translateY(0)';
    clearTimeout(t._t); t._t = setTimeout(function () { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; }, isErr ? 4200 : 3000);
  }

  /* modal: returns {el, close}. actions: [{label, cls, onClick(el, api)}] */
  function modal(o) {
    var ov = document.createElement('div');
    var pl = !!o.plain; // plain = clean confirmation dialog (title + X, message, divider, right-aligned buttons)
    ov.className = 'fixed inset-0 z-[60] flex justify-center bg-black/40 ' + (pl ? 'items-center p-4' : 'items-end p-0 sm:items-center sm:p-4');
    ov.innerHTML = '<div role="dialog" aria-modal="true" class="max-h-[92vh] w-full ' + (o.size || 'max-w-2xl') + ' overflow-y-auto ' + (pl ? 'rounded-xl bg-white p-6 text-slate-900' : 'rounded-t-2xl bg-card p-5 text-card-foreground sm:rounded-xl') + ' shadow-xl border border-border">' +
      '<div class="flex items-start justify-between gap-3 ' + (pl ? '' : 'border-b border-border pb-4') + '"><div><h2 class="text-lg font-heading font-semibold ' + (pl ? 'text-slate-900' : 'text-foreground') + '">' + esc(o.title) + '</h2>' +
      (o.sub ? '<p class="mt-1 text-xs text-muted-foreground">' + esc(o.sub) + '</p>' : '') + '</div>' +
      '<button type="button" data-x aria-label="Close" class="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted">' + icon('x', 'text-xl') + '</button></div>' +
      '<div class="' + (pl ? 'mt-2' : 'mt-5') + '" data-body>' + o.body + '</div>' +
      '<div class="' + (pl ? 'mt-6 flex flex-row justify-end gap-3 border-t border-slate-200 pt-4' : 'mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end') + '" data-foot></div></div>';
    document.body.appendChild(ov);
    var closed = false;
    var api = { el: ov, close: function () { if (closed) return; closed = true; ov.remove(); document.removeEventListener('keydown', key); if (o.onClose) o.onClose(); } };
    function key(e) { if (e.key === 'Escape') api.close(); }
    document.addEventListener('keydown', key);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) api.close(); });
    ov.querySelector('[data-x]').onclick = api.close;
    var foot = ov.querySelector('[data-foot]');
    (o.actions || [{ label: 'Close' }]).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = (a.cls || C.btn2) + (pl ? ' min-w-24 px-5' : ''); b.textContent = a.label;
      b.onclick = function () { a.onClick ? a.onClick(ov, api, b) : api.close(); };
      foot.appendChild(b);
    });
    var f = ov.querySelector('input:not([readonly]),select,textarea'); if (f && !o.noFocus) setTimeout(function () { f.focus(); }, 30);
    return api;
  }
  function confirmBox(o) {
    return new Promise(function (res) {
      var done = false, m = modal({ title: o.title, size: 'max-w-md', plain: !!o.plain, body: '<p class="text-sm ' + (o.plain ? 'leading-6 text-slate-600' : 'text-foreground') + '">' + o.message + '</p>', noFocus: 1,
        actions: [{ label: 'Cancel', onClick: function (e, a) { done = true; a.close(); res(false); } },
                  { label: o.ok || 'Confirm', cls: o.danger ? C.dng : C.btn, onClick: function (e, a) { done = true; a.close(); res(true); } }] });
      m.el.querySelector('[data-x]').addEventListener('click', function () { if (!done) res(false); });
    });
  }

  /* Export confirmation (CSV). Resolves true to proceed. Cancel, X, Esc or a backdrop click
     cancel the operation immediately (nothing is exported) and return to the Dashboard. */
  function goDashboard() {
    if (window.STIAdmin && STIAdmin.goTo) STIAdmin.goTo('admin_dashboard.html');
    else window.location.href = (location.pathname.indexOf('/pages/admin/') >= 0 ? '' : 'pages/admin/') + 'admin_dashboard.html';
  }
  function confirmOutput(o) {
    return new Promise(function (res) {
      var proceed = false;
      modal({ title: o.title, size: 'max-w-md', plain: true, noFocus: 1,
        body: '<p class="text-sm leading-6 text-slate-600">' + o.message + '</p>',
        onClose: function () { if (proceed) return; res(false); goDashboard(); },
        actions: [{ label: 'Cancel' },
                  { label: o.ok, cls: C.btn, onClick: function (e, a) { proceed = true; a.close(); res(true); } }] });
    });
  }

  /* form helpers */
  function field(label, ctl, o) {
    o = o || {};
    return '<label class="text-sm font-medium text-foreground ' + (o.span ? 'md:col-span-2' : '') + '">' + label +
      (o.req ? ' <span class="text-destructive">*</span>' : '') + (o.opt ? ' <span class="font-normal text-muted-foreground">Optional</span>' : '') + ctl +
      (o.hint ? '<span class="mt-1 block text-xs text-muted-foreground">' + o.hint + '</span>' : '') + '</label>';
  }
  function input(name, val, extra) { return '<input name="' + name + '" value="' + esc(val) + '" class="' + C.inp + '" ' + (extra || '') + '/>'; }
  function area(name, val, rows) { return '<textarea name="' + name + '" rows="' + (rows || 3) + '" class="' + C.inp + ' py-2">' + esc(val) + '</textarea>'; }
  function select(name, opts, sel, ph, cls) {
    var h = '<select name="' + name + '" class="' + (cls || C.inp) + '">';
    if (ph != null) h += '<option value="">' + esc(ph) + '</option>';
    opts.forEach(function (o) { if (typeof o === 'string') o = { v: o, l: o }; h += '<option value="' + esc(o.v) + '"' + (String(o.v) === String(sel) ? ' selected' : '') + '>' + esc(o.l) + '</option>'; });
    return h + '</select>';
  }
  function vals(root) {
    var o = {};
    root.querySelectorAll('[name]').forEach(function (e) { o[e.name] = e.type === 'checkbox' ? (o[e.name] || []).concat(e.checked ? [e.value] : []) : (e.value || '').trim(); });
    return o;
  }
  function badge(text, kind) {
    var m = { green: 'bg-[#2DC653] text-white', gray: 'bg-slate-100 text-slate-600', amber: 'bg-amber-100 text-amber-800', blue: 'bg-blue-100 text-blue-800', red: 'bg-red-100 text-red-700' };
    return '<span class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (m[kind] || m.gray) + '">' + esc(text) + '</span>';
  }
  function empty(ic, title, text, btn) {
    return '<section class="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">' + icon(ic, 'text-3xl text-muted-foreground') +
      '<h2 class="mt-3 text-lg font-heading font-semibold text-foreground">' + esc(title) + '</h2>' +
      (text ? '<p class="mt-1 text-sm text-muted-foreground">' + esc(text) + '</p>' : '') + (btn || '') + '</section>';
  }
  /* Pagination: always the same number of slots (<= 7) with fixed-size controls, so the bar never shifts or re-wraps while paging. */
  function pageSlots(page, pages) {
    if (pages <= 7) { var all = []; for (var i = 1; i <= pages; i++) all.push(i); return all; }
    if (page <= 4) return [1, 2, 3, 4, 5, '…', pages];
    if (page >= pages - 3) return [1, '…', pages - 4, pages - 3, pages - 2, pages - 1, pages];
    return [1, '…', page - 1, page, page + 1, '…', pages];
  }
  function pagerNav(page, pages) {
    var edge = 'inline-flex h-11 w-[6.5rem] shrink-0 items-center justify-center rounded-lg border border-border bg-background text-sm font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-50';
    var h = '<nav aria-label="Pagination" class="flex flex-nowrap items-center gap-2 overflow-x-auto sm:justify-end">';
    h += '<button type="button" data-act="pg" data-p="' + Math.max(1, page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + ' class="' + edge + '">Previous</button>';
    pageSlots(page, pages).forEach(function (n) {
      if (n === '…') { h += '<span aria-hidden="true" class="inline-flex h-11 w-8 shrink-0 items-center justify-center text-muted-foreground">…</span>'; return; }
      h += '<button type="button" data-act="pg" data-p="' + n + '" ' + (n === page ? 'aria-current="page"' : '') + ' class="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-3 text-sm font-semibold tabular-nums ' + (n === page ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground') + '">' + n + '</button>';
    });
    return h + '<button type="button" data-act="pg" data-p="' + Math.min(pages, page + 1) + '" ' + (page >= pages ? 'disabled' : '') + ' class="' + edge + '">Next</button></nav>';
  }
  function pager(page, total, per, noun) {
    var pages = Math.max(1, Math.ceil(total / per)), from = total ? (page - 1) * per + 1 : 0, to = Math.min(page * per, total);
    return '<div class="flex flex-col gap-3 border-t border-border p-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><p class="whitespace-nowrap tabular-nums">Showing ' + from + '–' + to + ' of ' + total + ' ' + noun + '</p>' + pagerNav(page, pages) + '</div>';
  }

  /* page header with bell (real activity), avatar, mobile menu */
  function header(o) {
    return '<header class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div class="flex items-start gap-3">' +
      '<button type="button" data-act="menu" aria-label="Open navigation" class="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground lg:hidden">' + icon('menu') + '</button>' +
      '<div><p class="text-sm font-semibold text-primary">' + esc(o.eyebrow || '') + '</p><h1 class="mt-1 text-2xl font-heading font-bold text-foreground">' + esc(o.title) + '</h1>' +
      (o.sub ? '<p class="mt-1 text-sm text-muted-foreground">' + esc(o.sub) + '</p>' : '') + '</div></div>' +
      '<div class="flex flex-wrap items-center gap-3">' + (o.actions || '') +
      '<div class="relative hidden items-center gap-3 sm:flex"><button type="button" data-act="bell" aria-label="Notifications" class="relative grid h-10 w-10 place-items-center rounded-lg border border-border bg-card text-muted-foreground">' + icon('bell') + '<span id="bell-badge" class="pointer-events-none absolute -right-1.5 -top-1.5 hidden h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-card"></span></button>' +
      '<div id="bell-pop" class="absolute right-0 top-12 z-40 hidden w-80 rounded-xl border border-border bg-card p-3 shadow-xl"></div>' +
      '<div class="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground" aria-hidden="true">A</div>' +
      '<div class="leading-tight"><p class="text-sm font-semibold text-foreground">Administrator</p><p class="mt-1 text-xs text-muted-foreground">Signed in</p></div></div></div></header>';
  }

  /* Unread-notification badge on the bell: counts activity newer than the last time the bell was opened. */
  var BELL_KEY = 'sti_bell_seen';
  async function refreshBell() {
    var b = document.getElementById('bell-badge'), btn = b && b.parentElement;
    if (!b || !window.STI) return;
    try {
      var on = await STI.getMeta('notifications', true), seen = Number(localStorage.getItem(BELL_KEY));
      if (!seen) seen = Date.now() - 24 * 3600 * 1000;
      var n = on ? (await STI.all('activity')).filter(function (a) { return Date.parse(a.time) > seen; }).length : 0;
      b.textContent = n > 9 ? '9+' : String(n);
      b.classList.toggle('hidden', !n); b.classList.toggle('inline-flex', !!n);
      if (btn) btn.setAttribute('aria-label', n ? 'Notifications, ' + n + ' new' : 'Notifications');
    } catch (_) {}
  }
  setInterval(refreshBell, 15000);
  window.addEventListener('focus', refreshBell);

  var handlers = {};
  function actions(h) { Object.assign(handlers, h); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    var pop = document.getElementById('bell-pop');
    if (pop && !e.target.closest('#bell-pop') && !(t && t.dataset.act === 'bell')) pop.classList.add('hidden');
    if (!t || t.disabled) return;
    var f = handlers[t.dataset.act];
    if (f) {
      e.preventDefault();
      var keep = null;
      if (t.dataset.act === 'pg') {
        keep = [];
        for (var n = t.parentElement; n; n = n.parentElement) if (n.scrollTop) keep.push([n, n.scrollTop]);
        var se = document.scrollingElement; if (se && se.scrollTop) keep.push([se, se.scrollTop]);
      }
      f(t, e);
      if (keep) { var back = function () { keep.forEach(function (k) { k[0].scrollTop = k[1]; }); }; back(); requestAnimationFrame(back); }
    }
  });
  actions({
    menu: function () {
      var a = document.querySelector('aside'); if (!a) return;
      var open = a.classList.toggle('mobile-open'), bd = document.getElementById('sti-bd');
      if (open && !bd) { bd = document.createElement('div'); bd.id = 'sti-bd'; bd.className = 'fixed inset-0 z-40 bg-black/40 lg:hidden'; bd.onclick = function () { a.classList.remove('mobile-open'); bd.remove(); }; document.body.appendChild(bd); }
      else if (!open && bd) bd.remove();
    },
    bell: async function () {
      var pop = document.getElementById('bell-pop'); if (!pop) return;
      pop.classList.toggle('hidden');
      try { localStorage.setItem(BELL_KEY, String(Date.now())); } catch (_) {}
      refreshBell();
      var on = await STI.getMeta('notifications', true), list = (await STI.all('activity')).slice(-5).reverse();
      pop.innerHTML = !on ? '<p class="p-3 text-sm text-muted-foreground">Notifications are turned off in Activity &amp; Settings.</p>' :
        !list.length ? '<p class="p-3 text-sm text-muted-foreground">No notifications yet.</p>' :
        '<p class="px-2 pb-2 text-xs font-semibold text-muted-foreground">Recent activity</p>' + list.map(function (a) {
          return '<div class="rounded-lg px-2 py-2 text-sm hover:bg-muted"><p class="font-medium text-foreground">' + esc(a.action) + '</p><p class="text-xs text-muted-foreground">' + esc(a.module) + ' · ' + esc(STI.fmtDT(a.time)) + '</p></div>';
        }).join('') + '<a href="settings.html" class="mt-1 block rounded-lg px-2 py-2 text-xs font-semibold text-primary hover:bg-muted">View all activity →</a>';
    }
  });

  /* ========== GLOBAL THEME (light / dark) ==========
   * Source of truth: localStorage "themePreference" ("light" | "dark").
   * Visuals come from static css/theme.css (html[data-theme="dark"]).
   * JS only flips the data-theme attribute — never rewrites stylesheets.
   */
  var THEME_KEY = 'themePreference';

  function getThemePreference() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      if (t === 'dark' || t === 'light') return t;
    } catch (e) {}
    return 'light';
  }

  function applyThemeStyles(theme) {
    theme = theme === 'dark' ? 'dark' : 'light';
    try {
      document.documentElement.setAttribute('data-theme', theme);
    } catch (e) {}
    updateThemeToggleUI(theme);
  }

  function setThemePreference(theme) {
    theme = theme === 'dark' ? 'dark' : 'light';
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    applyThemeStyles(theme);
    if (g.STI && typeof STI.setMeta === 'function') {
      try { STI.setMeta('dark', theme === 'dark'); } catch (e) {}
    }
    return theme;
  }

  function updateThemeToggleUI(theme) {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    var dark = theme === 'dark';
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', dark ? 'Light mode' : 'Dark mode');
  }

  function toggleTheme() {
    return setThemePreference(getThemePreference() === 'dark' ? 'light' : 'dark');
  }

  // Sync attribute as soon as this script runs (css/theme.css already loaded)
  applyThemeStyles(getThemePreference());

  /* admin guard + theme settings */
  function requireAdmin() {
    if (!sessionStorage.getItem('sti_admin')) { location.replace('admin_sign_in.html'); return false; }
    return true;
  }
  async function applySettings() {
    var pref = getThemePreference();
    var metaDark = false, compact = false;
    try {
      metaDark = await STI.getMeta('dark', false);
      compact = await STI.getMeta('compact', false);
    } catch (e) {}
    try {
      if (!localStorage.getItem(THEME_KEY) && metaDark) {
        pref = 'dark';
        localStorage.setItem(THEME_KEY, 'dark');
      }
    } catch (e) {}
    try {
      if (metaDark !== (pref === 'dark')) await STI.setMeta('dark', pref === 'dark');
    } catch (e) {}
    applyThemeStyles(pref);
    try {
      document.documentElement.classList.toggle('compact-ui', !!compact);
    } catch (e) {}
  }

  function main(html) {
    var m = document.querySelector('main');
    m.innerHTML = html;
    refreshBell();
    /* Prefer inline SVG icons so cards/stats stay visible offline */
    if (window.STIAdmin && typeof window.STIAdmin.hydrateAllIcons === 'function') {
      window.STIAdmin.hydrateAllIcons(m);
    } else {
      m.querySelectorAll('iconify-icon').forEach(function (el) {
        var name = (el.getAttribute('icon') || '').replace(/^lucide:/, '');
        if (!name) return;
        var tmp = document.createElement('span');
        tmp.innerHTML = icon(name, el.className || 'text-lg');
        if (tmp.firstChild && tmp.firstChild.tagName === 'svg' && el.parentNode) el.parentNode.replaceChild(tmp.firstChild, el);
      });
    }
  }

  g.UI = { C: C, esc: esc, icon: icon, toast: toast, modal: modal, confirm: confirmBox, confirmOutput: confirmOutput, field: field, input: input, area: area, select: select,
           vals: vals, badge: badge, empty: empty, pager: pager, pagerNav: pagerNav, refreshBell: refreshBell, header: header, actions: actions, requireAdmin: requireAdmin, applySettings: applySettings, main: main,
           getTheme: getThemePreference, setTheme: setThemePreference, toggleTheme: toggleTheme, applyTheme: applyThemeStyles };
  g.STIAdmin = { showToast: toast };
})(window);
