/** Elections – create, view, edit, activate/deactivate, schedule, positions */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc, S = { el: [], pos: [], cands: [], part: [] };
  async function load() {
    var d = await Promise.all([STI.all('elections'), STI.all('positions'), STI.all('candidates'), STI.all('participation')]);
    S.el = d[0].sort(function (a, b) { return b.id - a.id; }); S.pos = d[1].sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); S.cands = d[2]; S.part = d[3]; render();
  }
  function tc(t) { return String(t || '').toLowerCase().replace(/(^|\s)\S/g, function (m) { return m.toUpperCase(); }); }
  /* ---- Election card (same panel, polished): consistent tiles, soft status badge, uniform buttons ---- */
  var LABEL = { OPEN: 'Active', SCHEDULED: 'Scheduled', DRAFT: 'Draft', PAUSED: 'Paused', CLOSED: 'Closed', ENDED: 'Completed' };
  var BADGE = {
    OPEN: ['bg-emerald-50 text-emerald-700 ring-emerald-200', 'bg-emerald-500'], SCHEDULED: ['bg-blue-50 text-blue-700 ring-blue-200', 'bg-blue-500'],
    DRAFT: ['bg-slate-100 text-slate-600 ring-slate-200', 'bg-slate-400'], PAUSED: ['bg-amber-50 text-amber-800 ring-amber-200', 'bg-amber-500'],
    CLOSED: ['bg-red-50 text-red-700 ring-red-200', 'bg-red-500'], ENDED: ['bg-violet-50 text-violet-700 ring-violet-200', 'bg-violet-500']
  };
  function statusBadge(ph) {
    var b = BADGE[ph] || BADGE.DRAFT;
    return '<span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ' + b[0] + '"><span class="h-1.5 w-1.5 rounded-full ' + b[1] + '" aria-hidden="true"></span>' + esc(LABEL[ph] || tc(ph)) + '</span>';
  }
  var BTN = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 whitespace-nowrap @[31rem]:flex-auto @[31rem]:px-2 @[31rem]:text-[13px] @2xl:px-5 @2xl:text-sm',
      BTN2 = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground transition hover:bg-muted whitespace-nowrap @[31rem]:flex-auto @[31rem]:px-2 @[31rem]:text-[13px] @2xl:px-5 @2xl:text-sm';
  function dt(s) {
    var d = s ? new Date(s) : null; if (!d || isNaN(d)) return ['—', ''];
    return [d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }), d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })];
  }
  function card(e) {
    var ph = STI.phase(e), nc = S.cands.filter(function (c) { return c.electionId === e.id; }).length, nv = S.part.filter(function (p) { return p.electionId === e.id; }).length;
    /* Every tile: label on top, value at the bottom, same height. Dates get a time line; counts get a larger number. */
    var tile = function (label, val, sub, cols) {
      return '<div class="flex min-h-[5.5rem] flex-col justify-between rounded-xl border border-border/60 bg-muted p-3.5 ' + cols + '"><p class="text-xs font-medium text-muted-foreground">' + label + '</p><div>' +
        '<p class="' + (sub == null ? 'text-2xl font-bold leading-none' : 'text-sm font-semibold leading-snug') + ' text-foreground">' + val + '</p>' + (sub ? '<p class="mt-0.5 text-xs text-muted-foreground">' + sub + '</p>' : '') + '</div></div>';
    };
    var D = 'col-span-3 @2xl:col-span-1', N = 'col-span-2 @2xl:col-span-1', st = dt(e.start), en = dt(e.end);
    var b = '<button type="button" data-act="e-view" data-id="' + e.id + '" class="' + BTN2 + '">Details</button><button type="button" data-act="e-edit" data-id="' + e.id + '" class="' + BTN2 + '">Edit Election</button>';
    if (e.status === 'open') b = '<button type="button" data-act="e-pause" data-id="' + e.id + '" class="' + BTN + '">Pause Voting</button><button type="button" data-act="e-close" data-id="' + e.id + '" class="' + BTN2 + '">Close Election</button>' + b;
    else if (e.status === 'paused' || e.status === 'draft') b = '<button type="button" data-act="e-open" data-id="' + e.id + '" class="' + BTN + '">' + (e.status === 'draft' ? 'Activate' : 'Resume Voting') + '</button>' + b;
    else b = '<button type="button" data-act="e-open" data-id="' + e.id + '" class="' + BTN2 + '">Reopen</button>' + b;
    /* Poster = this card's own background (cover + center, no stretching) under a translucent white layer; no poster = plain card as before. */
    var bg = e.poster ? '<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10"><div class="absolute inset-0 bg-cover bg-center bg-no-repeat" style="background-image:url(\'' + e.poster + '\')"></div>' +
      '<div class="absolute inset-0" style="background:linear-gradient(180deg,rgba(255,255,255,.88),rgba(255,255,255,.74));background:linear-gradient(180deg,color-mix(in srgb,var(--card,#fff) 88%,transparent),color-mix(in srgb,var(--card,#fff) 74%,transparent))"></div></div>' : '';
    return '<article class="@container flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6' + (e.poster ? ' relative isolate overflow-hidden' : '') + '">' + bg + '<div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="flex flex-wrap items-center gap-x-3 gap-y-2"><h2 class="text-xl font-heading font-bold leading-snug text-foreground">' + esc(e.name) + '</h2>' + statusBadge(ph) + '</div>' +
      '<p class="mt-1.5 text-sm text-muted-foreground">' + esc(e.description || 'No description.') + '</p></div>' +
      '<div class="flex shrink-0 items-center"><button type="button" data-act="e-reset" data-id="' + e.id + '" aria-label="Reset votes to 0" title="Reset votes to 0" class="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted">' + UI.icon('rotate-ccw') + '</button>' +
      '<button type="button" data-act="e-del" data-id="' + e.id + '" aria-label="Delete Election" title="Delete Election" class="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-destructive transition hover:bg-destructive/10">' + UI.icon('trash-2') + '</button></div></div>' +
      '<div class="mb-5 mt-5 grid grid-cols-6 gap-3 @2xl:grid-cols-5">' + tile('Voting Starts', st[0], st[1], D) + tile('Voting Ends', en[0], en[1], D) + tile('Positions', (e.positionIds || []).length, null, N) + tile('Candidates', nc, null, N) + tile('Ballots', nv, null, N) + '</div>' +
      '<div class="mt-auto flex flex-wrap gap-2.5 border-t border-border pt-5 @[31rem]:flex-nowrap @[31rem]:gap-2 @2xl:gap-2.5">' + b +
      '<a href="results.html?e=' + e.id + '" class="' + BTN2 + '">View Results</a></div></article>';
  }
  function render() {
    var h = UI.header({ eyebrow: 'STI College Legazpi', title: 'Elections', sub: 'Create and manage school elections.', actions: '<button type="button" data-act="e-add" class="' + C.btn + '">' + UI.icon('plus', 'mr-1') + 'Add Election</button>' });
    h += S.el.length ? '<section class="mt-6 grid gap-4 xl:grid-cols-2">' + S.el.map(card).join('') + '</section>' :
      '<div class="mt-6">' + UI.empty('vote', 'No Elections Yet', 'Create your first election, pick its positions and set the voting schedule.', '<button type="button" data-act="e-add" class="mt-4 ' + C.btn + '">Create Election</button>') + '</div>';
    UI.main(h);
  }
  function toLocal(s) { if (!s) return ''; var d = new Date(s); return isNaN(d) ? '' : new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  /* Election poster: stored on the election record itself (field `poster`, a resized JPEG data URL) – optional and backward-compatible. */
  var POSTER_ICON = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>';
  function posterPrev(src, name) { return src ? '<img alt="' + esc(name || 'Election poster') + '" src="' + src + '" class="h-full w-full object-contain"/>' : '<span class="flex flex-col items-center gap-1 text-muted-foreground">' + POSTER_ICON + '<span class="text-xs">No Poster</span></span>'; }
  function readPoster(file) {
    return new Promise(function (res, rej) {
      if (!/^image\/(jpeg|png)$/.test(file.type)) return rej(new Error('Poster must be a PNG, JPG or JPEG.'));
      if (file.size > 5 * 1024 * 1024) return rej(new Error('Poster must be 5 MB or smaller.'));
      var rd = new FileReader(); rd.onerror = function () { rej(new Error('Could not read that file.')); };
      rd.onload = function () {
        var im = new Image(); im.onerror = function () { rej(new Error('That file is not a valid image.')); };
        im.onload = function () {
          var k = Math.min(1, 1400 / Math.max(im.width, im.height)), cv = document.createElement('canvas'), cx;
          cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k)); cx = cv.getContext('2d');
          cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
          res(cv.toDataURL('image/jpeg', .88));
        }; im.src = rd.result;
      }; rd.readAsDataURL(file);
    });
  }
  function openForm(e) {
    var ed = !!e; e = e || { positionIds: [] }; var poster = e.poster || '';
    var checks = S.pos.filter(function (p) { return p.status === 'Active' || (e.positionIds || []).indexOf(p.id) >= 0; }).map(function (p) {
      return '<label class="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"><input type="checkbox" name="positionIds" value="' + p.id + '" ' + ((e.positionIds || []).indexOf(p.id) >= 0 ? 'checked' : '') + '/> <span>' + esc(p.name) + '<span class="text-xs text-muted-foreground"> · up to ' + p.limit + '</span></span></label>';
    }).join('') || '<p class="text-sm text-muted-foreground">No positions yet. Add Positions first on the Positions page.</p>';
    var hasChecks = checks.indexOf('type="checkbox"') >= 0;
    var m = UI.modal({ title: ed ? 'Edit Election' : 'Create Election', body: '<form id="ef" class="grid gap-4 md:grid-cols-2" onsubmit="return false">' + UI.field('Election Name', UI.input('name', e.name || '', 'placeholder="e.g. Student Council Election"'), { req: 1, span: 1 }) +
      UI.field('Description', UI.input('description', e.description || ''), { opt: 1 }) + UI.field('Voting Starts', UI.input('start', toLocal(e.start), 'type="datetime-local"'), { req: 1 }) + UI.field('Voting Ends', UI.input('end', toLocal(e.end), 'type="datetime-local"'), { req: 1 }) +
      '<div class="md:col-span-2"><div class="flex items-center justify-between gap-2"><p class="text-sm font-medium text-foreground">Positions in This Election</p>' + (hasChecks ? '<button type="button" data-act="pos-select-all" class="text-sm font-semibold text-primary hover:underline">Select All</button>' : '') + '</div><div class="mt-2 grid gap-2 sm:grid-cols-2">' + checks + '</div></div>' +
      '<div class="md:col-span-2"><p class="text-sm font-medium text-foreground">Upload Election Poster <span class="font-normal text-muted-foreground">Optional</span></p>' +
      '<div id="pst-box" class="mt-2 flex flex-col gap-4 rounded-xl border border-dashed border-border bg-muted/40 p-4 transition sm:flex-row sm:items-center"><div id="pst-prev" class="grid h-44 w-full shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-card sm:w-36">' + posterPrev(poster, e.name) + '</div>' +
      '<div class="min-w-0"><p class="text-sm font-medium text-foreground" id="pst-title">' + (poster ? 'Current Poster' : 'Add a Poster for This Election') + '</p><p class="mt-0.5 text-xs text-muted-foreground">PNG, JPG or JPEG · Max 5 MB · Drag and drop an image here or choose a file.</p>' +
      '<div class="mt-3 flex flex-wrap gap-2"><button type="button" id="pst-pick" class="' + C.btn2 + '">' + (poster ? 'Replace Poster' : 'Choose Poster') + '</button><button type="button" id="pst-rm" class="' + C.btn2 + ' text-destructive' + (poster ? '' : ' hidden') + '">Remove Poster</button></div>' +
      '<input id="pst-file" type="file" accept="image/png,image/jpeg" class="hidden"/></div></div></div></form>',
      actions: [{ label: 'Cancel' }, { label: ed ? 'Save Changes' : 'Create Election', cls: C.btn, onClick: async function (el, api) {
        var f = UI.vals(el.querySelector('#ef'));
        if (!f.name) return UI.toast('Election name is required.', 'error');
        if (!f.start || !f.end) return UI.toast('Set the start and end date/time.', 'error');
        if (new Date(f.end) <= new Date(f.start)) return UI.toast('End must be after the start.', 'error');
        var ids = (f.positionIds || []).filter(Boolean).map(Number);
        var rec = Object.assign({ status: 'draft' }, e, { name: f.name, description: f.description, start: new Date(f.start).toISOString(), end: new Date(f.end).toISOString(), positionIds: ids });
        if (poster) rec.poster = poster; else delete rec.poster; // only touched when the admin adds, replaces or removes a poster
        await STI.save('elections', rec); STI.log((ed ? 'Updated election ' : 'Created election ') + f.name, 'Elections'); api.close(); await load(); UI.toast('Election saved.', 'success');
      } }] });
    (function () {
      var file = m.el.querySelector('#pst-file'), prev = m.el.querySelector('#pst-prev'), pick = m.el.querySelector('#pst-pick'), rm = m.el.querySelector('#pst-rm'), ttl = m.el.querySelector('#pst-title'), box = m.el.querySelector('#pst-box');
      function sync() { prev.innerHTML = posterPrev(poster, e.name); pick.textContent = poster ? 'Replace Poster' : 'Choose Poster'; rm.classList.toggle('hidden', !poster); ttl.textContent = poster ? (poster === e.poster ? 'Current Poster' : 'New Poster (Not Saved Yet)') : 'Add a Poster for This Election'; }
      function take(f) { if (!f) return; readPoster(f).then(function (d) { poster = d; sync(); }, function (err) { UI.toast(err.message, 'error'); }).then(function () { file.value = ''; }); }
      pick.onclick = function () { file.click(); };
      file.onchange = function () { take(file.files[0]); };
      rm.onclick = function () { poster = ''; sync(); };
      ['dragenter', 'dragover'].forEach(function (n) { box.addEventListener(n, function (ev) { ev.preventDefault(); box.classList.add('border-primary'); }); });
      ['dragleave', 'drop'].forEach(function (n) { box.addEventListener(n, function (ev) { ev.preventDefault(); box.classList.remove('border-primary'); }); });
      box.addEventListener('drop', function (ev) { take(ev.dataTransfer && ev.dataTransfer.files[0]); });
    })();
    if (hasChecks) {
      var btn = m.el.querySelector('[data-act="pos-select-all"]');
      if (btn) btn.onclick = function () {
        var boxes = m.el.querySelectorAll('input[name="positionIds"]');
        var allOn = Array.prototype.every.call(boxes, function (b) { return b.checked; });
        boxes.forEach(function (b) { b.checked = !allOn; });
        btn.textContent = allOn ? 'Select All' : 'Deselect All';
      };
    }
  }
  function get(t) { return S.el.find(function (e) { return e.id == t.dataset.id; }); }
  async function setStatus(e, st, msg) {
    if (st === 'open') {
      if (!(e.positionIds || []).length) return UI.toast('Add at least one position to this election first (Edit Election).', 'error');
      if (!S.cands.some(function (c) { return c.electionId === e.id && c.status === 'Active'; })) return UI.toast('Register at least one candidate for this election first.', 'error');
      for (var o of S.el) if (o.id !== e.id && o.status === 'open') { o.status = 'paused'; await STI.save('elections', o); }
    }
    e.status = st; await STI.save('elections', e); STI.log(msg + ': ' + e.name, 'Elections'); await load(); UI.toast(msg + '.', 'success');
  }
  UI.actions({
    'e-add': function () { openForm(); }, 'e-edit': function (t) { openForm(get(t)); },
    'e-open': function (t) { setStatus(get(t), 'open', 'Election activated'); }, 'e-pause': function (t) { setStatus(get(t), 'paused', 'Voting paused'); },
    'e-close': async function (t) { if (await UI.confirm({ title: 'Close Election?', message: 'Voters will no longer be able to vote. You can reopen it later.', ok: 'Close Election', danger: 1 })) setStatus(get(t), 'closed', 'Election closed'); },
    'e-view': function (t) {
      var e = get(t), ph = STI.phase(e);
      UI.modal({ title: e.name, sub: e.description, body: (e.poster ? '<div class="mb-4 grid max-h-80 place-items-center overflow-hidden rounded-lg border border-border bg-muted"><img alt="' + esc(e.name) + ' poster" src="' + e.poster + '" class="max-h-80 w-auto max-w-full object-contain"/></div>' : '') + '<div class="grid gap-3 sm:grid-cols-3"><div class="rounded-lg bg-muted p-3"><p class="text-xs text-muted-foreground">Status</p><p class="mt-1 text-sm font-semibold">' + (LABEL[ph] || tc(ph)) + '</p></div><div class="rounded-lg bg-muted p-3"><p class="text-xs text-muted-foreground">Voting Starts</p><p class="mt-1 text-sm font-semibold">' + STI.fmtDT(e.start) + '</p></div><div class="rounded-lg bg-muted p-3"><p class="text-xs text-muted-foreground">Voting Ends</p><p class="mt-1 text-sm font-semibold">' + STI.fmtDT(e.end) + '</p></div></div><h3 class="mt-5 text-sm font-semibold text-foreground">Positions &amp; Candidates</h3><div class="mt-2 divide-y divide-border rounded-lg border border-border">' +
        ((e.positionIds || []).map(function (id) { return S.pos.find(function (p) { return p.id === id; }); }).filter(Boolean).map(function (p) {
          var n = S.cands.filter(function (c) { return c.electionId === e.id && c.positionId === p.id; }).length;
          return '<div class="flex justify-between px-4 py-2 text-sm"><span class="font-medium text-foreground">' + esc(p.name) + '</span><span class="text-muted-foreground">' + n + ' candidate' + (n === 1 ? '' : 's') + '</span></div>';
        }).join('') || '<p class="p-4 text-sm text-muted-foreground">No positions assigned.</p>') + '</div>', actions: [{ label: 'Close' }, { label: 'Edit', cls: C.btn, onClick: function (el, a) { a.close(); openForm(e); } }] });
    },
    'e-reset': async function (t) {
      var e = get(t), n = S.part.filter(function (p) { return p.electionId === e.id; }).length;
      if (!n) return UI.toast('There are no votes to reset for this election.');
      if (!await UI.confirm({ title: 'Reset votes to 0?', message: 'This permanently deletes all <b>' + n + '</b> submitted ballot' + (n === 1 ? '' : 's') + ' for <b>' + esc(e.name) + '</b>. Every voter will be able to vote again. Candidates, voters and the election itself are kept.', ok: 'Reset to 0', danger: 1 })) return;
      var word = prompt('Type RESET to confirm.'); if (word !== 'RESET') return UI.toast('Reset cancelled.');
      try { var r = await STI.resetVotes(e.id); STI.log('Reset votes to 0 (' + r.ballots + ' ballots) for ' + e.name, 'Elections'); await load(); UI.toast('Voting reset to 0.', 'success'); } catch (err) { UI.toast('Could not reset votes: ' + err.message, 'error'); }
    },
    'e-del': async function (t) {
      var e = get(t);
      if (S.part.some(function (p) { return p.electionId === e.id; })) return UI.toast('This election has recorded votes and cannot be deleted. Close it instead to preserve results.', 'error');
      if (!await UI.confirm({ title: 'Delete Election?', message: 'Delete <b>' + esc(e.name) + '</b>? Candidates assigned to it will remain but become unassigned.', ok: 'Delete', danger: 1 })) return;
      for (var c of S.cands) if (c.electionId === e.id) { c.electionId = null; await STI.save('candidates', c); }
      await STI.del('elections', e.id); STI.log('Deleted election ' + e.name, 'Elections'); load(); UI.toast('Election deleted.', 'success');
    }
  });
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
  window.STIPageInits['election.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
