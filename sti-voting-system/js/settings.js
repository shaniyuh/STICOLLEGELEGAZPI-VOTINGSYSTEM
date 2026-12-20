/** Activity & Settings */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc, S = { log: [], q: '', page: 1, per: 10, m: {} };
  async function load() {
    S.log = (await STI.all('activity')).reverse();
    var k = ['dark', 'compact', 'notifications', 'school', 'email', 'phone'], v = await Promise.all(k.map(function (x) { return STI.getMeta(x); }));
    k.forEach(function (x, i) { S.m[x] = v[i]; });
    // One-time update of the stored school information to the requested values; later edits made by the admin are kept.
    if (!(await STI.getMeta('schoolInfoV1'))) {
      S.m.school = 'STI COLLEGE LEGAZPI'; S.m.email = 'legazpi.sti.edu.ph'; S.m.phone = '09388706530';
      await STI.setMeta('school', S.m.school); await STI.setMeta('email', S.m.email); await STI.setMeta('phone', S.m.phone); await STI.setMeta('schoolInfoV1', true);
    }
    if (S.m.notifications == null) S.m.notifications = true; render();
  }
  function tgl(k, t, d) {
    return '<div class="flex items-center justify-between gap-4 rounded-lg border border-border p-4"><div><p class="text-sm font-semibold text-foreground">' + t + '</p><p class="text-xs text-muted-foreground">' + d + '</p></div><button type="button" role="switch" aria-checked="' + !!S.m[k] + '" data-act="s-tgl" data-k="' + k + '" class="relative h-6 w-11 shrink-0 rounded-full ' + (S.m[k] ? 'bg-primary' : 'bg-slate-300') + '"><span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style="left:' + (S.m[k] ? '1.375rem' : '.125rem') + '"></span></button></div>';
  }
  /* On multi-page logs, pad the last page with invisible rows so the table (and everything below it) keeps the same height. */
  function fillRows(total, st) {
    if (total <= S.per) return '';
    var n = S.per - Math.min(S.per, total - st), r = '<tr aria-hidden="true" class="invisible"><td class="' + C.td + ' whitespace-nowrap">&nbsp;</td><td class="' + C.td + '">&nbsp;</td><td class="' + C.td + '">&nbsp;</td><td class="px-5 py-3">' + UI.badge('Success', 'green') + '</td></tr>';
    return new Array(n + 1).join(r);
  }
  function render() {
    var q = S.q.toLowerCase(), l = S.log.filter(function (a) { return !q || (a.action + ' ' + a.module + ' ' + a.status).toLowerCase().indexOf(q) >= 0; }), st = (S.page - 1) * S.per;
    var h = UI.header({ eyebrow: 'Administration', title: 'Activity & Settings' });
    h += '<section class="mt-6 grid gap-6 xl:grid-cols-3"><div class="' + C.card + ' xl:col-span-2 p-0"><div class="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between"><div><h2 class="text-lg font-heading font-semibold text-foreground">Activity Logs</h2><p class="mt-1 text-xs text-muted-foreground">Recent changes made in the system.</p></div><div class="flex gap-2"><label class="relative">' + UI.icon('search', 'absolute left-3 top-3 text-lg text-muted-foreground') + '<input id="a-q" type="search" value="' + esc(S.q) + '" placeholder="Search activity" class="min-h-11 rounded-lg border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"/></label><button type="button" data-act="s-clear" class="' + C.btn2 + '">Clear log</button></div></div>';
    h += !l.length ? '<p class="px-5 pb-8 text-center text-sm text-muted-foreground">' + (S.log.length ? 'No activity matches your search.' : 'No activity recorded yet.') + '</p>' :
      '<div class="overflow-x-auto"><table class="w-full min-w-[560px] text-left text-sm"><thead class="bg-muted text-xs text-muted-foreground"><tr>' + ['Time', 'Action', 'Module', 'Status'].map(function (x) { return '<th class="' + C.th + '">' + x + '</th>'; }).join('') + '</tr></thead><tbody class="divide-y divide-border">' +
      l.slice(st, st + S.per).map(function (a) { return '<tr><td class="' + C.td + ' whitespace-nowrap text-muted-foreground">' + esc(STI.fmtDT(a.time)) + '</td><td class="' + C.td + ' text-foreground">' + esc(a.action) + '</td><td class="' + C.td + ' whitespace-nowrap">' + esc(a.module) + '</td><td class="px-5 py-3">' + UI.badge(a.status, 'green') + '</td></tr>'; }).join('') + fillRows(l.length, st) + '</tbody></table></div>' + UI.pager(S.page, l.length, S.per, 'entries');
    h += '</div><div class="' + C.card + '"><h2 class="text-lg font-heading font-semibold text-foreground">Interface settings</h2><p class="mt-1 text-xs text-muted-foreground">Choose how your workspace feels.</p><div class="mt-4 space-y-3">' + tgl('dark', 'Dark theme', 'Use a darker interface.') + tgl('compact', 'Compact view', 'Show more records in tables.') + tgl('notifications', 'Notifications', 'Show election activity in the bell menu.') + '</div></div></section>';
    h += '<section class="mt-6 grid gap-6 xl:grid-cols-2"><div class="' + C.card + '"><div class="flex items-start justify-between"><div><h2 class="text-lg font-heading font-semibold text-foreground">School information</h2><p class="mt-1 text-xs text-muted-foreground">Keep the election workspace details current.</p></div></div><form id="sf" class="mt-4 grid gap-4" onsubmit="return false">' +
      UI.field('School name', UI.input('school', S.m.school || 'STI COLLEGE LEGAZPI')) + UI.field('School email', UI.input('email', S.m.email || '', 'type="email"')) + UI.field('Contact number', UI.input('phone', S.m.phone || '')) + '</form><div class="mt-4 flex gap-3"><button type="button" data-act="s-school" class="' + C.btn + '">Save changes</button><button type="button" data-act="s-cancel" class="' + C.btn2 + '">Cancel</button></div></div>' +
      '<div class="' + C.card + '"><h2 class="text-lg font-heading font-semibold text-foreground">Administrator account</h2><p class="mt-1 text-xs text-muted-foreground">Change the username or password used to sign in.</p><form id="af" class="mt-4 grid gap-4" onsubmit="return false">' +
      UI.field('Username', UI.input('user', JSON.parse(sessionStorage.getItem('sti_admin') || '{}').user || 'admin')) + UI.field('Current password', UI.input('cur', '', 'type="password" autocomplete="current-password"'), { req: 1 }) + UI.field('New password', UI.input('np', '', 'type="password" autocomplete="new-password"'), { opt: 1, hint: 'Leave blank to keep the current password. Minimum 6 characters.' }) +
      '</form><div class="mt-4 flex flex-wrap gap-3"><button type="button" data-act="s-admin" class="' + C.btn + '">Update account</button><button type="button" data-act="s-reset" class="' + C.dng + '">Reset all system data</button></div></div></section>';
    UI.main(h);
    var f = document.getElementById(S._f); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
  }
  UI.actions({
    pg: function (t) { S.page = +t.dataset.p; render(); },
    's-tgl': async function (t) {
      var k = t.dataset.k;
      S.m[k] = !S.m[k];
      await STI.setMeta(k, S.m[k]);
      if (k === 'dark' && UI.setTheme) UI.setTheme(S.m[k] ? 'dark' : 'light');
      await UI.applySettings();
      STI.log('Changed setting: ' + k, 'Settings');
      load();
    },
    's-school': async function () { var f = UI.vals(document.getElementById('sf')); for (var k of ['school', 'email', 'phone']) await STI.setMeta(k, f[k]); STI.log('Updated school information', 'Settings'); UI.toast('School information saved.', 'success'); load(); },
    's-cancel': function () { render(); },
    's-clear': async function () { if (await UI.confirm({ title: 'Clear activity log?', message: 'All activity entries will be removed.', ok: 'Clear', danger: 1 })) { await STI.clear('activity'); load(); } },
    's-admin': async function () {
      var f = UI.vals(document.getElementById('af')), cur = JSON.parse(sessionStorage.getItem('sti_admin') || '{}').user || 'admin';
      if (!f.cur) return UI.toast('Enter your current password.', 'error'); if (f.np && f.np.length < 6) return UI.toast('New password must be at least 6 characters.', 'error'); if (!f.user) return UI.toast('Username is required.', 'error');
      try { await STI.changeAdmin(cur, f.cur, f.user, f.np); STI.log('Updated administrator account', 'Settings'); UI.toast('Administrator account updated.', 'success'); load(); } catch (e) { UI.toast(e.message, 'error'); }
    },
    's-reset': async function () {
      if (!await UI.confirm({ title: 'Reset all system data?', message: 'This permanently deletes ALL voters, courses, party lists, candidates, positions, elections, ballots and activity. The administrator account is kept.', ok: 'Delete everything', danger: 1 })) return;
      var word = prompt('Type RESET to confirm.'); if (word !== 'RESET') return UI.toast('Reset cancelled.');
      for (var s of ['voters', 'courses', 'parties', 'candidates', 'positions', 'elections', 'ballots', 'participation', 'activity']) await STI.clear(s);
      Object.keys(localStorage).filter(function (k) { return k.indexOf('sti_draft_') === 0; }).forEach(function (k) { localStorage.removeItem(k); });
      UI.toast('All system data cleared.', 'success'); load();
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'a-q') { S.q = e.target.value; S.page = 1; S._f = 'a-q'; render(); S._f = null; } });
  function boot(opts) {
    opts = opts || {};
    if (!UI.requireAdmin()) return Promise.resolve();
    // On soft navigation, theme is already applied — skip applySettings to avoid work/flash
    if (opts.soft) return Promise.resolve(load());
    // Render right away; theme/compact settings apply in parallel instead of delaying first content
    var settings = UI.applySettings();
    return Promise.all([Promise.resolve(settings).catch(function () {}), load()]);
  }
  window.STIPageInits = window.STIPageInits || {};
  window.STIPageInits['settings.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
