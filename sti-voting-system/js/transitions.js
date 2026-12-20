/**
 * Smooth page-to-page transitions (visual only - no layout, colour or design changes).
 *
 * Chrome / Edge (cross-document View Transitions): the old page stays on screen, slides/fades out,
 * and the new page slides/fades in only once it is fully styled and its data is ready - so there is
 * never a blank or half-styled flash between pages.
 *
 * Other browsers: the page fades out on click and the next page fades in once it is ready.
 * Reduced-motion users get instant navigation. A failsafe always reveals the page.
 *
 * Loading screen: the first time the site is opened in a browser tab, a branded loading screen covers the
 * page until it is fully ready (first launch also prepares the starter data, which can take a few seconds).
 */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VT = !reduce && ('CSSViewTransitionRule' in window);
  var OUT = 220, IN = 420, revealed = false, t0 = Date.now();
  var splash = false;
  try { if (!sessionStorage.getItem('sti_splash')) { splash = true; sessionStorage.setItem('sti_splash', '1'); } } catch (e) {}
  var LOGO = (function () { try { return document.currentScript.src.replace(/js\/[^\/]*$/, 'assets/sti-logo-icon@2x.png'); } catch (e) { return ''; } })();

  var css = d.createElement('style');
  if (VT) {
    css.textContent =
      '@view-transition{navigation:auto}' +
      '::view-transition-group(root){background:var(--background,#F8FAFC)}' +
      '::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal}' +
      '::view-transition-old(root){animation:sti-vt-out ' + OUT + 'ms cubic-bezier(.4,0,1,1) both}' +
      '::view-transition-new(root){animation:sti-vt-in ' + IN + 'ms cubic-bezier(.16,1,.3,1) both}' +
      '@keyframes sti-vt-out{to{opacity:0;transform:translateY(-10px) scale(.994)}}' +
      '@keyframes sti-vt-in{from{opacity:0;transform:translateY(18px) scale(.996)}}';
  } else {
    css.textContent =
      'html.sti-hold body{opacity:0;transform:translateY(14px)}' +
      'html.sti-leaving body{opacity:0;transform:translateY(-10px);transition:opacity ' + OUT + 'ms ease-in,transform ' + OUT + 'ms ease-in;pointer-events:none}' +
      'html.sti-ready body{opacity:1;transform:none;transition:opacity ' + IN + 'ms cubic-bezier(.16,1,.3,1),transform ' + IN + 'ms cubic-bezier(.16,1,.3,1)}' +
      '@media (prefers-reduced-motion:reduce){html.sti-hold body,html.sti-leaving body{opacity:1!important;transform:none!important;transition:none!important}}';
  }
  (d.head || root).appendChild(css);

  var splashEl = null;
  if (splash) {
    var sc = d.createElement('style');
    var dark = false; try { dark = localStorage.getItem('themePreference') === 'dark'; } catch (e) {}
    sc.textContent =
      '#sti-splash{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:var(--background,' + (dark ? '#0B1220' : '#F8FAFC') + ');color:var(--foreground,' + (dark ? '#F1F5F9' : '#0F172A') + ');font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;opacity:1;transition:opacity .35s ease}' +
      '#sti-splash.sti-out{opacity:0;pointer-events:none}' +
      '#sti-splash .sti-tile{width:84px;height:84px;border-radius:22px;background:#FFF200;display:grid;place-items:center;box-shadow:0 10px 30px rgba(37,99,235,.18);animation:sti-pop .7s cubic-bezier(.16,1,.3,1) both}' +
      '#sti-splash .sti-tile img{width:56px;height:56px;display:block}' +
      '#sti-splash .sti-name{text-align:center;animation:sti-rise .7s .1s cubic-bezier(.16,1,.3,1) both}' +
      '#sti-splash .sti-name b{display:block;font-size:15px;letter-spacing:.08em;color:var(--primary,#2563EB)}' +
      '#sti-splash .sti-name span{display:block;margin-top:3px;font-size:13px;color:var(--muted-foreground,#64748B)}' +
      '#sti-splash .sti-bar{width:190px;height:5px;border-radius:99px;background:rgba(100,116,139,.22);overflow:hidden;animation:sti-rise .7s .2s cubic-bezier(.16,1,.3,1) both}' +
      '#sti-splash .sti-bar i{display:block;height:100%;width:42%;border-radius:99px;background:var(--primary,#2563EB);animation:sti-slide 1.15s ease-in-out infinite}' +
      '#sti-splash .sti-msg{min-height:18px;font-size:12.5px;color:var(--muted-foreground,#64748B);text-align:center;max-width:280px}' +
      '@keyframes sti-slide{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}' +
      '@keyframes sti-pop{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}' +
      '@keyframes sti-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
      '@media (prefers-reduced-motion:reduce){#sti-splash *{animation:none!important}#sti-splash .sti-bar i{width:100%}}';
    (d.head || root).appendChild(sc);
    splashEl = d.createElement('div');
    splashEl.id = 'sti-splash'; splashEl.setAttribute('role', 'status'); splashEl.setAttribute('aria-live', 'polite');
    splashEl.innerHTML = '<div class="sti-tile">' + (LOGO ? '<img src="' + LOGO + '" alt="">' : '') + '</div>' +
      '<div class="sti-name"><b>STI COLLEGE LEGAZPI</b><span>Voting System</span></div>' +
      '<div class="sti-bar"><i></i></div><div class="sti-msg" id="sti-msg">Loading…</div>';
    root.appendChild(splashEl);
    setTimeout(function () { var m = d.getElementById('sti-msg'); if (m && splashEl.isConnected) m.textContent = 'Setting things up – the first launch can take a few seconds…'; }, 2500);
  }

  if (VT && !splash) {
    // hold the first paint of the new page until it is styled (supported by Chrome/Edge 124+)
    try {
      var l = d.createElement('link');
      l.rel = 'expect'; l.href = '#sti-ready'; l.setAttribute('blocking', 'render');
      (d.head || root).appendChild(l);
    } catch (e) {}
  } else if (!reduce && !splash) {
    root.classList.add('sti-hold');
  }

  function hideSplash() {
    if (!splashEl) return;
    var el = splashEl; splashEl = null;
    setTimeout(function () { el.classList.add('sti-out'); setTimeout(function () { el.remove(); }, 400); }, Math.max(0, 750 - (Date.now() - t0)));
  }
  function reveal() {
    if (revealed) return; revealed = true;
    hideSplash();
    var p = d.getElementById('sti-probe'); if (p) p.remove();
    if (VT) {
      if (!d.getElementById('sti-ready')) {
        var s = d.createElement('span'); s.id = 'sti-ready'; s.hidden = true;
        (d.body || root).appendChild(s);
      }
    } else {
      root.classList.remove('sti-leaving');
      root.classList.add('sti-ready');
      root.classList.remove('sti-hold');
      setTimeout(function () { root.classList.remove('sti-ready'); }, IN + 80);
    }
  }

  // Tailwind (browser build) compiles styles at runtime: wait until a utility class really applies
  function twReady() {
    if (!d.body) return false;
    var t = d.getElementById('sti-probe');
    if (!t) { t = d.createElement('div'); t.id = 'sti-probe'; t.className = 'hidden'; d.body.appendChild(t); return false; }
    return getComputedStyle(t).display === 'none';
  }
  function afterFrames() {
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(reveal, 60); }); });
  }
  function start() {
    var tw0 = Date.now();
    (function poll() {
      if (twReady() || Date.now() - tw0 > 1200) {
        var dbReady = (window.STI && STI.open) ? Promise.resolve(STI.open()).catch(function () {}) : Promise.resolve();
        Promise.race([dbReady, new Promise(function (r) { setTimeout(r, splash ? 25000 : 1200); })]).then(afterFrames);
      } else requestAnimationFrame(poll);
    })();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
  setTimeout(reveal, splash ? 30000 : 2500); // failsafe - never leave the page hidden/blocked

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { revealed = false; root.classList.remove('sti-leaving', 'sti-hold'); reveal(); }
  });

  function go(url, replace) {
    var nav = function () { replace ? location.replace(url) : (location.href = url); };
    if (VT || reduce) return nav();
    root.classList.add('sti-leaving');
    setTimeout(nav, OUT);
  }
  window.STITransition = { go: go };

  // Fallback browsers only: fade out on link clicks
  if (!VT && !reduce) {
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var h = a.getAttribute('href');
      if (!h || h.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(h)) return;
      if (a.origin !== location.origin || !/\.html?(\?|#|$)/i.test(a.pathname + a.search)) return;
      e.preventDefault(); go(a.href);
    }, false);
  }
})();
