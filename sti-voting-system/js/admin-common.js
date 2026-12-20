/**
 * Voting System - Admin Common Functionality
 * Sidebar layout matched to the Voter Management reference screenshot.
 * Preserves existing colors, rounded corners, icons, and branding.
 */
(function () {
  'use strict';

  const NAV_MAP = {
    'Dashboard': 'admin_dashboard.html',
    'Admin Dashboard': 'admin_dashboard.html',
    'Elections': 'election.html',
    'Positions': 'position.html',
    'Partylist & Candidates': 'candidates.html',
    'Voter Management': 'voter_management.html',
    'Results': 'results.html',
    'View Results': 'results.html',
    'Activity & Settings': 'settings.html',
    'Welcome': 'admin_sign_in.html'
  };

  function getPageBase() {
    const path = window.location.pathname;
    if (path.includes('/pages/admin/')) return '';
    return 'pages/admin/';
  }

  /* Page → script map for soft navigation (no full reload) */
  const PAGE_SCRIPTS = {
    'admin_dashboard.html': '../../js/admin-dashboard.js',
    'election.html': '../../js/elections.js',
    'position.html': '../../js/positions.js',
    'candidates.html': '../../js/candidates.js',
    'voter_management.html': '../../js/voter-management.js',
    'results.html': '../../js/results.js',
    'settings.html': '../../js/settings.js'
  };

  const loadedScripts = Object.create(null);
  let navBusy = false;

  function currentPageFile() {
    const path = window.location.pathname || '';
    const parts = path.split('/').filter(Boolean);
    return parts[parts.length - 1] || 'admin_dashboard.html';
  }

  function setActiveNav(pageFile) {
    const links = document.querySelectorAll('aside nav a, aside a');
    links.forEach((a) => {
      const href = (a.getAttribute('href') || '').split('/').pop();
      const isLogout = (a.textContent || '').toLowerCase().includes('log out');
      if (isLogout) return;
      const active = href === pageFile;
      a.classList.toggle('bg-primary', active);
      a.classList.toggle('font-semibold', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[src="' + src + '"]')) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load ' + src));
      document.body.appendChild(s);
    });
  }

  function ensureScript(pageFile) {
    return new Promise(async (resolve, reject) => {
      try {
        // Extra deps for some pages
        if (pageFile === 'voter_management.html' || pageFile === 'results.html') {
          if (typeof XLSX === 'undefined') {
            await loadScriptOnce('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
          }
        }
        if (window.STIPageInits && typeof window.STIPageInits[pageFile] === 'function') {
          resolve();
          return;
        }
        const src = PAGE_SCRIPTS[pageFile];
        if (!src) {
          reject(new Error('No script for ' + pageFile));
          return;
        }
        if (loadedScripts[pageFile]) {
          let n = 0;
          const wait = () => {
            if (window.STIPageInits && window.STIPageInits[pageFile]) return resolve();
            if (++n > 40) return reject(new Error('Init timeout for ' + pageFile));
            setTimeout(wait, 25);
          };
          wait();
          return;
        }
        loadedScripts[pageFile] = true;
        await loadScriptOnce(src);
        let n = 0;
        const wait = () => {
          if (window.STIPageInits && window.STIPageInits[pageFile]) return resolve();
          if (++n > 40) return reject(new Error('Init timeout for ' + pageFile));
          setTimeout(wait, 25);
        };
        wait();
      } catch (e) {
        reject(e);
      }
    });
  }

  let pendingNav = null;

  async function softNavigate(pageFile, push, search) {
    search = search || '';
    if (!PAGE_SCRIPTS[pageFile]) {
      window.location.href = getPageBase() + pageFile + search;
      return;
    }
    // A click that arrives mid-navigation is queued (latest wins) instead of silently dropped
    if (navBusy) { pendingNav = { pageFile: pageFile, push: push, search: search }; return; }
    if (pageFile === currentPageFile() && push !== false && search === (window.location.search || '')) {
      setActiveNav(pageFile);
      return;
    }
    navBusy = true;
    window.__STI_SOFT_NAV = true;
    try {
      setActiveNav(pageFile);
      if (push !== false) {
        try { history.pushState({ stiAdminPage: pageFile }, '', getPageBase() + pageFile + search); } catch (_) { /* file:// pages can't pushState; still switch content without reloading */ }
      }
      // Do NOT clear main here — keeps previous content visible until new render (no blink)
      await ensureScript(pageFile);
      const boot = window.STIPageInits && window.STIPageInits[pageFile];
      if (typeof boot === 'function') {
        await boot({ soft: true });
      } else {
        throw new Error('No boot for ' + pageFile);
      }
      hydrateAllIcons(document.querySelector('main') || document);
      const aside = document.querySelector('aside');
      if (aside) aside.classList.remove('mobile-open');
      const bd = document.getElementById('sti-bd');
      if (bd) bd.remove();
    } catch (err) {
      console.error('[STI soft nav]', err);
      // Last resort only — soft nav failed
      window.__STI_SOFT_NAV = false;
      window.location.href = getPageBase() + pageFile + search;
      return;
    } finally {
      navBusy = false;
      window.__STI_SOFT_NAV = false;
    }
    if (pendingNav) {
      const n = pendingNav; pendingNav = null;
      softNavigate(n.pageFile, n.push, n.search);
    }
  }

  function setupNavigation() {
    // Normalize hrefs on sidebar links
    document.querySelectorAll('aside a').forEach((a) => {
      const label = (a.getAttribute('data-uxm-link') || a.textContent || '').trim();
      const key = Object.keys(NAV_MAP).find((k) => label.includes(k) || k.includes(label));
      if (key && NAV_MAP[key]) a.setAttribute('href', getPageBase() + NAV_MAP[key]);
      if (label.toLowerCase().includes('log out') || label === 'Welcome') {
        a.setAttribute('href', getPageBase() + 'admin_sign_in.html');
        a.setAttribute('data-sti-logout', '1');
      }
    });

    // Capture-phase delegation: intercept before browser navigates (prevents full reload)
    if (!window.__STI_NAV_BOUND) {
      window.__STI_NAV_BOUND = true;
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href]');
        if (!a) return;
        if (a.getAttribute('data-sti-logout') === '1') {
          if (!confirm('Are you sure you want to log out?')) {
            e.preventDefault();
            e.stopPropagation();
          } else {
            try { sessionStorage.removeItem('sti_admin'); } catch (_) {}
          }
          return;
        }
        // Leave new-tab / modified clicks and external links to the browser
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (a.target && a.target !== '_self') return;
        const href = a.getAttribute('href') || '';
        if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.charAt(0) === '#' || href.indexOf('/') >= 0) return;
        const qi = href.indexOf('?');
        const pageFile = (qi >= 0 ? href.slice(0, qi) : href);
        const search = qi >= 0 ? href.slice(qi) : '';
        if (!pageFile || !PAGE_SCRIPTS[pageFile]) return;
        e.preventDefault();
        e.stopPropagation();
        const pop = document.getElementById('bell-pop');
        if (pop) pop.classList.add('hidden');
        softNavigate(pageFile, true, search);
      }, true);

      window.addEventListener('popstate', () => {
        const pageFile = currentPageFile();
        if (PAGE_SCRIPTS[pageFile]) softNavigate(pageFile, false, window.location.search || '');
      });
    }

    const cur = currentPageFile();
    if (PAGE_SCRIPTS[cur]) loadedScripts[cur] = true;
    setActiveNav(cur);
  }

  /**
   * Match the reference screenshot:
   * - Full-height dark navy sidebar with rounded corners
   * - Logo + branding at top with thin divider
   * - Compact, evenly spaced nav items (no large empty gaps)
   * - Blue rounded active state
   * - Logout permanently anchored at the bottom
   * - Sidebar stays fixed while main content scrolls
   */
  function fixSidebarLayout() {
    // Target only the main left navigation sidebar (first / dark one)
    const aside = document.querySelector('aside.bg-foreground, aside[class*="bg-foreground"]') ||
                  document.querySelector('aside');
    if (!aside) return;

    // Core layout – matches screenshot proportions
    const baseClasses = [
      'hidden', 'lg:flex',
      'flex-col',
      'w-64', 'shrink-0',
      'rounded-2xl',
      'bg-foreground',
      'p-4',
      'shadow-sm',
      'h-[calc(100vh-1.5rem)]',
      'sticky', 'top-3',
      'overflow-hidden',
      'ml-3', 'my-3', 'mr-0'
    ];

    // Rebuild class list while preserving any page-specific tokens we still need
    const keep = (aside.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    const merged = new Set([...baseClasses, ...keep.filter(c =>
      !['p-5', 'p-4', 'h-full', 'h-screen', 'min-h-screen'].includes(c)
    )]);
    // Force the layout classes
    baseClasses.forEach(c => merged.add(c));
    aside.setAttribute('class', Array.from(merged).join(' '));

    // --- Logo / branding block ---
    const brand = aside.querySelector(':scope > div');
    if (brand) {
      brand.className = 'flex items-center gap-3 border-b border-white/10 pb-4 mb-1 shrink-0';
    }

    // --- Navigation ---
    // Spread items to occupy the full vertical space between brand and logout
    const nav = aside.querySelector('nav');
    if (nav) {
      nav.className = 'flex-1 flex flex-col gap-0.5 pt-3 text-sm overflow-y-auto min-h-0';

      nav.querySelectorAll('a').forEach((a) => {
        const isActive = a.hasAttribute('aria-current') ||
                         a.classList.contains('bg-primary') ||
                         a.classList.contains('font-semibold');

        let cls = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-primary-foreground transition-colors';
        if (isActive) {
          cls += ' bg-primary font-semibold';
          a.setAttribute('aria-current', 'page');
        } else {
          cls += ' hover:bg-primary/80';
        }
        a.className = cls;

        const icon = a.querySelector('iconify-icon');
        if (icon) {
          icon.classList.add('text-lg', 'shrink-0');
          hydrateIcon(icon);
        }
      });
    }

    // --- Logout (always last, always at bottom) ---
    let logout = Array.from(aside.querySelectorAll('a')).find(
      (a) => (a.textContent || '').toLowerCase().includes('log out')
    );

    if (logout) {
      // Pull it out of nav if it somehow lives there
      if (logout.parentElement === nav) {
        aside.appendChild(logout);
      }

      logout.className =
        'flex items-center gap-3 rounded-lg px-3 py-2.5 mt-auto shrink-0 text-sm text-primary-foreground hover:bg-primary/80 transition-colors border-t border-white/10 pt-3';

      // Guarantee it is the last child
      if (aside.lastElementChild !== logout) {
        aside.appendChild(logout);
      }

      // Ensure the log-out icon is present and sized
      const icon = logout.querySelector('iconify-icon');
      if (icon) {
        icon.classList.add('text-lg', 'shrink-0');
        hydrateIcon(icon);
      }
    }
  }

  /** Replace iconify-icon with inline SVG from UI.icon so icons work offline */
  function hydrateIcon(el) {
    if (!el || !window.UI || !UI.icon) return;
    const name = (el.getAttribute('icon') || '').replace(/^lucide:/, '');
    if (!name) return;
    const cls = el.className || 'text-lg shrink-0';
    const tmp = document.createElement('span');
    tmp.innerHTML = UI.icon(name, cls);
    const svg = tmp.firstChild;
    if (svg && svg.tagName === 'svg' && el.parentNode) {
      el.parentNode.replaceChild(svg, el);
    }
  }

  function hydrateAllIcons(root) {
    (root || document).querySelectorAll('iconify-icon').forEach(hydrateIcon);
  }

  function setupMobileToggle() {
    document.querySelectorAll('button').forEach((btn) => {
      const icon = btn.querySelector('iconify-icon');
      if (icon && (icon.getAttribute('icon') || '').includes('menu')) {
        btn.addEventListener('click', () => {
          const aside = document.querySelector('aside.bg-foreground, aside');
          if (aside) {
            aside.classList.toggle('hidden');
            aside.classList.toggle('flex');
            aside.classList.toggle('fixed');
            aside.classList.toggle('z-50');
            aside.classList.toggle('inset-y-0');
            aside.classList.toggle('left-0');
          }
        });
      }
    });
  }

  function showToast(message, type = 'info') {
    let toast = document.getElementById('sti-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'sti-toast';
      toast.style.cssText =
        'position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;padding:0.75rem 1.25rem;border-radius:0.75rem;font-size:0.875rem;font-weight:600;box-shadow:0 10px 30px -8px rgba(15,23,42,0.2);transition:opacity 0.3s;max-width:20rem;';
      document.body.appendChild(toast);
    }
    toast.style.background = type === 'error' ? '#DC2626' : type === 'success' ? '#2DC653' : '#2563EB';
    toast.style.color = '#fff';
    toast.textContent = message;
    toast.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.opacity = '0'; }, 2800);
  }

  window.STIAdmin = Object.assign(window.STIAdmin || {}, { setupNavigation, fixSidebarLayout, hydrateAllIcons, hydrateIcon, goTo: function (pageFile) { return softNavigate(pageFile, true, ''); } });

  
  function injectResponsiveStyles() {
    if (document.getElementById('sti-responsive-css')) return;
    var style = document.createElement('style');
    style.id = 'sti-responsive-css';
    style.textContent = [
      '/* Keep sidebar logo image crisp */',
      'aside img[alt="STI Logo"] { object-fit: contain; max-width: 100%; max-height: 100%; }',
      '@media (max-width: 1024px) {',
      '  aside.bg-foreground, aside[class*="bg-foreground"] {',
      '    position: fixed !important; left: 0; top: 0; height: 100vh !important;',
      '    margin: 0 !important; border-radius: 0 1rem 1rem 0 !important; z-index: 50;',
      '    transform: translateX(-105%); transition: transform 0.25s ease;',
      '  }',
      '  aside.bg-foreground.mobile-open, aside[class*="bg-foreground"].mobile-open {',
      '    display: flex !important;',
      '    transform: translateX(0); box-shadow: 4px 0 24px rgba(0,0,0,0.25);',
      '  }',
      '  main { min-width: 0 !important; overflow-x: auto; }',
      '}',
      '@media (max-width: 640px) {',
      '  main { padding-left: 0.75rem !important; padding-right: 0.75rem !important; }',
      '  .min-h-11 { min-height: 2.5rem; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  
  function injectLayoutTighten() {
    if (document.getElementById('sti-layout-tighten')) return;
    var s = document.createElement('style');
    s.id = 'sti-layout-tighten';
    s.textContent = 'main{max-width:100%!important;width:100%!important}' +'main .mx-auto{max-width:100%!important;margin-left:0!important;margin-right:0!important}' +'.flex.flex-1.gap-4,.flex.flex-1.gap-0,.flex.flex-1.gap-2{gap:0!important}' +'body>div.min-h-screen,div.min-h-screen.w-full{padding:0!important;margin:0!important}' +'aside{border-radius:1rem!important}' +'aside img[alt="STI Logo"],img[alt="STI Logo"]{object-fit:cover!important;width:100%!important;height:100%!important;display:block!important;max-width:none!important;}aside .rounded-xl.bg-\[\#FFF200\],.rounded-xl.bg-yellow-400{padding:0!important;overflow:hidden!important;line-height:0!important;}' +''
    document.head.appendChild(s);
  }

  // Layout fix-ups run ONCE, as early as possible. This script sits at the end of <body>, so the
  // sidebar markup already exists and the rewrite happens before first paint rather than after
  // DOMContentLoaded (which made the sidebar/logo visibly jump on every full page load).
  let layoutReady = false;
  function initLayout() {
    hydrateAllIcons(document);
    if (layoutReady || !document.querySelector('aside')) return;
    layoutReady = true;
    injectLayoutTighten();
    injectResponsiveStyles();
    fixSidebarLayout();
    setupNavigation();
  }
  initLayout();
  document.addEventListener('DOMContentLoaded', initLayout);
})();
