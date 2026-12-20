/** Partylists & Candidates – CRUD against IndexedDB */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc;
  var S = { tab: 'parties', parties: [], cands: [], courses: [], pos: [], elecs: [], part: [], q: '', fpos: '', fparty: '', fcourse: '', pq: '', page: 1, per: 9 };

  async function load() {
    var d = await Promise.all([STI.all('parties'), STI.all('candidates'), STI.all('courses'), STI.all('positions'), STI.all('elections'), STI.all('ballots')]);
    S.parties = d[0].sort(function (a, b) { return a.name.localeCompare(b.name); }); S.cands = d[1].map(STI.normCand); S.courses = d[2].sort(function (a, b) { return a.code.localeCompare(b.code); });
    S.pos = d[3].sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); S.elecs = d[4]; S.ballots = d[5]; render();
  }
  var pName = function (id) { var p = S.parties.find(function (x) { return x.id === id; }); return p ? p.name : 'Independent'; };
  var posName = function (id) { var p = S.pos.find(function (x) { return x.id === id; }); return p ? p.name : '—'; };
  var elName = function (id) { var e = S.elecs.find(function (x) { return x.id === id; }); return e ? e.name : 'Unassigned'; };
  function avatar(c, cls) {
    cls = cls || 'h-14 w-14';
    if (c.photo) return '<img alt="' + esc(c.name) + '" src="' + c.photo + '" class="' + cls + ' shrink-0 rounded-full object-cover"/>';
    var ini = c.name.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    return '<div class="' + cls + ' grid shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-primary">' + esc(ini) + '</div>';
  }
  function hasVotes(id, key) {
    return (S.ballots || []).some(function (b) { return Object.keys(b.selections || {}).some(function (p) { return (b.selections[p] || []).indexOf(id) >= 0; }); });
  }

  function render() {
    var h = UI.header({ eyebrow: 'Election Setup', title: 'Partylist & Candidates', sub: 'Manage election partylists and candidate profiles.',
      actions: '<button type="button" data-act="pl-add" class="' + C.btn2 + '">' + UI.icon('plus') + 'Add Partylist</button><button type="button" data-act="cd-add" class="' + C.btn + '">' + UI.icon('plus') + 'Add Candidate</button>' });
    var tab = function (k, l, n) { return '<button type="button" data-act="tab" data-t="' + k + '" class="min-h-11 rounded-lg px-4 text-sm font-semibold ' + (S.tab === k ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground') + '">' + l + ' <span class="opacity-80">(' + n + ')</span></button>'; };
    h += '<div class="mt-6 flex flex-wrap gap-2">' + tab('parties', 'Partylists', S.parties.length) + tab('cands', 'Candidates', S.cands.length) + '</div>';
    UI.main(h + (S.tab === 'parties' ? partiesHtml() : candsHtml()));
    var f = document.activeElement; var id = S._focus; if (id) { var el = document.getElementById(id); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
  }

  function partiesHtml() {
    var q = S.pq.toLowerCase(), l = S.parties.filter(function (p) { return !q || (p.name + ' ' + (p.description || '') + ' ' + (p.course || '')).toLowerCase().indexOf(q) >= 0; });
    var bar = '<div class="mt-4 ' + C.card + ' p-4"><label class="relative block">' + UI.icon('search', 'absolute left-3 top-3 text-lg text-muted-foreground') + '<input id="pl-q" type="search" value="' + esc(S.pq) + '" placeholder="Search partylist" class="min-h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"/></label></div>';
    if (!S.parties.length) return bar + '<div class="mt-4">' + UI.empty('flag', 'No party lists available', 'Add a party list so candidates can be registered under it.', '<button type="button" data-act="pl-add" class="mt-4 ' + C.btn + '">Add Partylist</button>') + '</div>';
    if (!l.length) return bar + '<div class="mt-4">' + UI.empty('search', 'No party lists match your search') + '</div>';
    return bar + '<section class="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div class="overflow-x-auto"><table class="w-full min-w-[760px] text-left text-sm"><thead class="bg-muted text-xs text-muted-foreground"><tr>' +
      ['Partylist', 'Description', 'Course', 'Members', 'Status', 'Actions'].map(function (x) { return '<th class="' + C.th + '">' + x + '</th>'; }).join('') + '</tr></thead><tbody class="divide-y divide-border">' +
      l.map(function (p) {
        var n = S.cands.filter(function (c) { return c.partyId === p.id; }).length;
        return '<tr><td class="' + C.td + ' font-semibold text-foreground">' + esc(p.name) + '</td><td class="' + C.td + ' text-muted-foreground">' + esc(p.description || '—') + '</td><td class="' + C.td + '">' + esc(p.course || 'All Courses') + '</td><td class="' + C.td + '">' + n + '</td><td class="px-5 py-3">' + UI.badge(p.status, p.status === 'Active' ? 'green' : 'gray') + '</td><td class="px-5 py-3 whitespace-nowrap">' +
          ['view:View:text-foreground', 'edit:Edit:text-primary', 'del:Delete:text-destructive'].map(function (a) { a = a.split(':'); return '<button type="button" data-act="pl-' + a[0] + '" data-id="' + p.id + '" class="mr-3 text-sm font-semibold hover:underline ' + a[2] + '">' + a[1] + '</button>'; }).join('') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
  }

  function filteredCands() {
    var q = S.q.toLowerCase();
    return S.cands.filter(function (c) {
      return (!q || (c.name + ' ' + c.course).toLowerCase().indexOf(q) >= 0) && (!S.fpos || String(c.positionId) === S.fpos) &&
        (!S.fparty || (S.fparty === 'none' ? !c.partyId : String(c.partyId) === S.fparty)) && (!S.fcourse || c.course === S.fcourse);
    }).sort(function (a, b) { return (S.pos.findIndex(function (p) { return p.id === a.positionId; }) - S.pos.findIndex(function (p) { return p.id === b.positionId; })) || elName(a.electionId).localeCompare(elName(b.electionId)) || a.name.localeCompare(b.name); });
  }
  /* Same markup as UI.pager, but driven by the position-packed page list. */
  function cdPager(page, pages, from, to, total) {
    return '<div class="flex flex-col gap-3 border-t border-border p-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><p class="whitespace-nowrap tabular-nums">Showing ' + from + '–' + to + ' of ' + total + ' candidates</p>' + UI.pagerNav(page, pages) + '</div>';
  }
  function candsHtml() {
    var bar = '<div class="mt-4 ' + C.card + ' p-4"><div class="grid gap-3 lg:grid-cols-4"><label class="relative">' + UI.icon('search', 'absolute left-3 top-3 text-lg text-muted-foreground') + '<input id="cd-q" type="search" value="' + esc(S.q) + '" placeholder="Search candidate name" class="min-h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"/></label>' +
      UI.select('fpos', S.pos.map(function (p) { return { v: p.id, l: p.name }; }), S.fpos, 'All positions', C.flt) +
      UI.select('fparty', [{ v: 'none', l: 'Independent' }].concat(S.parties.map(function (p) { return { v: p.id, l: p.name }; })), S.fparty, 'All groups', C.flt) +
      UI.select('fcourse', S.courses.map(function (c) { return c.code; }), S.fcourse, 'All Courses', C.flt) + '</div></div>';
    if (!S.cands.length) return bar + '<div class="mt-4">' + UI.empty('users', 'No candidates available', 'Add a candidate and assign their course, party list and election position.', '<button type="button" data-act="cd-add" class="mt-4 ' + C.btn + '">Add Candidate</button>') + '</div>';
    var l = filteredCands(); if (!l.length) return bar + '<div class="mt-4">' + UI.empty('search', 'No candidates match the current filters') + '</div>';
    var multiEl = S.elecs.length > 1, all = [];
    l.forEach(function (c) {
      var key = c.positionId + '|' + c.electionId, g = all[all.length - 1];
      if (!g || g.key !== key) { g = { key: key, c: c, items: [] }; all.push(g); }
      g.items.push(c);
    });
    /* Pages are packed by position: a position's cards stay together on one page. They only continue on the next page
     * when that position alone has more candidates than one page can hold (S.per card slots). */
    var pages = [], cur = { groups: [], n: 0 };
    function flush() { if (cur.n) pages.push(cur); cur = { groups: [], n: 0 }; }
    all.forEach(function (g) {
      if (g.items.length > S.per) {
        flush();
        var parts = []; for (var i = 0; i < g.items.length; i += S.per) parts.push({ key: g.key, c: g.c, items: g.items.slice(i, i + S.per) });
        var last = parts.pop(); parts.forEach(function (pt) { pages.push({ groups: [pt], n: pt.items.length }); });
        cur = { groups: [last], n: last.items.length }; // the leftover cards stay open so the next position can share that page
        return;
      }
      if (cur.n + g.items.length > S.per) flush();
      cur.groups.push(g); cur.n += g.items.length;
    });
    flush();
    if (S.page > pages.length || S.page < 1) S.page = 1;
    var pg = pages[S.page - 1], groups = pg.groups, before = pages.slice(0, S.page - 1).reduce(function (n, x) { return n + x.n; }, 0);
    function cardHtml(c) {
      return '<article class="' + C.card + ' flex h-full flex-col"><div class="flex items-start gap-3">' + avatar(c) + '<div class="min-w-0 flex-1"><div class="flex items-start justify-between gap-2"><div><h3 class="font-semibold text-foreground">' + esc(c.name) + '</h3><p class="text-sm text-muted-foreground">' + esc(posName(c.positionId)) + '</p></div>' + UI.badge(c.status, c.status === 'Active' ? 'green' : 'gray') + '</div><p class="mt-1 text-xs text-muted-foreground">' + esc(pName(c.partyId)) + ' · ' + esc(c.course) + '</p><p class="text-xs text-muted-foreground">' + esc(elName(c.electionId)) + '</p></div></div>' +
        '<p class="mb-4 mt-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">' + esc(c.credentials || 'No credentials provided.') + '</p><div class="mt-auto flex flex-wrap gap-3 border-t border-border pt-3">' +
        '<button type="button" data-act="cd-view" data-id="' + c.id + '" class="text-sm font-semibold text-foreground hover:underline">View</button><button type="button" data-act="cd-edit" data-id="' + c.id + '" class="text-sm font-semibold text-primary hover:underline">Edit</button><button type="button" data-act="cd-toggle" data-id="' + c.id + '" class="text-sm font-semibold text-foreground hover:underline">' + (c.status === 'Active' ? 'Deactivate' : 'Activate') + '</button><button type="button" data-act="cd-del" data-id="' + c.id + '" class="text-sm font-semibold text-destructive hover:underline">Delete</button></div></article>';
    }
    return bar + groups.map(function (g) {
      return '<section class="mt-6"><div class="flex flex-wrap items-baseline gap-x-3"><h2 class="font-heading text-lg font-semibold text-foreground">' + esc(posName(g.c.positionId)) + '</h2>' + (multiEl ? '<span class="text-sm text-muted-foreground">' + esc(elName(g.c.electionId)) + '</span>' : '') + '</div><div class="mt-3 grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">' + g.items.map(cardHtml).join('') + '</div></section>';
    }).join('') + '<div class="mt-4 overflow-hidden rounded-2xl border border-border bg-card">' + cdPager(S.page, pages.length, before + 1, before + pg.n, l.length) + '</div>';
  }

  /* ---------- party list ---------- */
  function partyForm(p) {
    var e = !!p; p = p || { status: 'Active' };
    UI.modal({ title: e ? 'Edit partylist' : 'Add partylist', size: 'max-w-xl', body: '<form id="plf" class="grid gap-4" onsubmit="return false">' + UI.field('Partylist name', UI.input('name', p.name || '', 'placeholder="e.g. ALPAS"'), { req: 1 }) +
      UI.field('Description', UI.area('description', p.description || '', 3), { opt: 1 }) +
      UI.field('Course', UI.select('course', S.courses.map(function (c) { return { v: c.code, l: c.code + (c.name ? ' – ' + c.name : '') }; }), p.course || '', 'All Courses'), { hint: S.courses.length ? 'Choose the course this party list represents, or leave as All Courses.' : 'No courses yet — add courses in Voter Management → Manage Courses.' }) +
      UI.field('Status', UI.select('status', ['Active', 'Inactive'], p.status)) + '</form>',
      actions: [{ label: 'Cancel' }, { label: e ? 'Save changes' : 'Save partylist', cls: C.btn, onClick: async function (el, api) {
        var f = UI.vals(el.querySelector('#plf'));
        if (!f.name) return UI.toast('Partylist name is required.', 'error');
        if (S.parties.some(function (x) { return x.id !== p.id && x.name.toLowerCase() === f.name.toLowerCase(); })) return UI.toast('A partylist with that name already exists.', 'error');
        var rec = await STI.save('parties', Object.assign({}, p, { name: f.name, description: f.description, course: f.course, status: f.status }));
        if (e) for (var c of S.cands) if (c.partyId === rec.id) { /* names are looked up live; nothing to sync */ }
        STI.log((e ? 'Updated partylist ' : 'Added partylist ') + f.name, 'Partylist & Candidates'); api.close(); await load(); UI.toast('Partylist saved.', 'success');
      } }] });
  }

  /* ---------- candidate ---------- */
  function posOptions(elId) {
    var e = S.elecs.find(function (x) { return x.id == elId; });
    return S.pos.filter(function (p) { return p.status === 'Active' && (!e || !(e.positionIds || []).length || e.positionIds.indexOf(p.id) >= 0); }).map(function (p) { return { v: p.id, l: p.name }; });
  }
  function candForm(c) {
    var e = !!c; c = c || { status: 'Active' };
    if (!S.courses.length) return UI.toast('Add at least one course first (Voter Management → Manage Courses).', 'error');
    if (!S.pos.length) return UI.toast('Add at least one position first (Positions page).', 'error');
    var photo = c.photo || '';
    var m = UI.modal({ title: e ? 'Edit candidate' : 'Add candidate', sub: 'Candidate profile', body: '<form id="cdf" class="grid gap-4 md:grid-cols-2" onsubmit="return false">' +
      '<div class="flex items-center gap-4 md:col-span-2"><div id="ph-prev">' + avatar(Object.assign({ name: c.name || '?' }, { photo: photo }), 'h-16 w-16') + '</div><div><p class="text-sm font-medium text-foreground">Candidate photo</p><p class="text-xs text-muted-foreground">JPG, JPEG or PNG · max 5 MB</p><input id="ph-file" type="file" accept="image/png,image/jpeg" class="mt-2 text-xs"/></div></div>' +
      UI.field('Full name', UI.input('name', c.name || '', 'placeholder="Registered full name"'), { req: 1, span: 1 }) +
      UI.field('Election', UI.select('electionId', S.elecs.map(function (x) { return { v: x.id, l: x.name }; }), c.electionId || '', S.elecs.length ? 'Select election' : 'No elections yet'), { req: 1 }) +
      UI.field('Position', '<span id="pos-wrap">' + UI.select('positionId', posOptions(c.electionId), c.positionId || '', 'Select position') + '</span>', { req: 1 }) +
      UI.field('Partylist', UI.select('partyId', S.parties.filter(function (p) { return p.status === 'Active' || p.id === c.partyId; }).map(function (p) { return { v: p.id, l: p.name }; }), c.partyId || '', 'Independent (no partylist)')) +
      UI.field('Course', UI.select('course', S.courses.map(function (x) { return { v: x.code, l: x.code + (x.name ? ' – ' + x.name : '') }; }), c.course || '', 'Select course'), { req: 1 }) +
      UI.field('Year level', UI.select('yearLevel', ['1st Year', '2nd Year', '3rd Year'], c.yearLevel || '', 'Select year level'), { opt: 1 }) +
      UI.field('Credentials', UI.area('credentials', c.credentials || '', 3), { span: 1, opt: 1 }) + UI.field('Advocacy', UI.area('advocacy', c.advocacy || '', 3), { span: 1, opt: 1 }) +
      UI.field('Campaign platform', UI.area('platform', c.platform || '', 3), { span: 1, opt: 1 }) + UI.field('Status', UI.select('status', ['Active', 'Inactive'], c.status)) + '</form>',
      actions: [{ label: 'Cancel' }, { label: e ? 'Save changes' : 'Save candidate', cls: C.btn, onClick: async function (el, api) {
        var f = UI.vals(el.querySelector('#cdf'));
        if (!f.name) return UI.toast('Full name is required.', 'error');
        if (!f.electionId) return UI.toast('Select the election.', 'error');
        if (!f.positionId) return UI.toast('Select a position.', 'error');
        if (!f.course) return UI.toast('Select a course.', 'error');
        if (S.cands.some(function (x) { return x.id !== c.id && x.name.toLowerCase() === f.name.toLowerCase() && String(x.electionId) === f.electionId && String(x.positionId) === f.positionId; })) return UI.toast('This candidate is already registered for that position.', 'error');
        var rec = Object.assign({}, c, { name: f.name, electionId: +f.electionId, positionId: +f.positionId, partyId: f.partyId ? +f.partyId : null, course: f.course, yearLevel: f.yearLevel, credentials: f.credentials, advocacy: f.advocacy, platform: f.platform, status: f.status, photo: photo });
        delete rec.bio; // legacy field; its text now lives in `credentials`
        await STI.save('candidates', rec);
        STI.log((e ? 'Updated candidate ' : 'Added candidate ') + f.name, 'Partylist & Candidates'); api.close(); await load(); UI.toast('Candidate saved.', 'success');
      } }] });
    m.el.querySelector('[name=electionId]').addEventListener('change', function (ev) {
      m.el.querySelector('#pos-wrap').innerHTML = UI.select('positionId', posOptions(ev.target.value), '', 'Select position');
    });
    m.el.querySelector('#ph-file').addEventListener('change', function (ev) {
      var file = ev.target.files[0]; if (!file) return;
      if (!/^image\/(jpeg|png)$/.test(file.type)) { ev.target.value = ''; return UI.toast('Photo must be a JPG or PNG.', 'error'); }
      if (file.size > 5 * 1024 * 1024) { ev.target.value = ''; return UI.toast('Photo must be 5 MB or smaller.', 'error'); }
      var rd = new FileReader();
      rd.onload = function () {
        var im = new Image(); im.onload = function () {
          var s = Math.min(1, 360 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s;
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); photo = cv.toDataURL('image/jpeg', .85);
          m.el.querySelector('#ph-prev').innerHTML = avatar({ name: 'x', photo: photo }, 'h-16 w-16');
        }; im.src = rd.result;
      }; rd.readAsDataURL(file);
    });
  }
  function viewCand(c) {
    var row = function (a, b) { return '<div class="rounded-lg bg-muted p-3"><p class="text-xs text-muted-foreground">' + a + '</p><p class="mt-1 text-sm font-semibold text-foreground">' + esc(b || '—') + '</p></div>'; };
    var blk = function (a, b) { return '<div class="mt-4"><h3 class="text-sm font-semibold text-foreground">' + a + '</h3><p class="mt-1 whitespace-pre-line text-sm text-muted-foreground">' + esc(b || 'Not provided.') + '</p></div>'; };
    UI.modal({ title: c.name, sub: posName(c.positionId) + ' · ' + elName(c.electionId), body: '<div class="flex items-center gap-4">' + avatar(c, 'h-20 w-20') + '<div>' + UI.badge(c.status, c.status === 'Active' ? 'green' : 'gray') + '</div></div><div class="mt-4 grid gap-3 sm:grid-cols-3">' + row('Partylist', pName(c.partyId)) + row('Course', c.course) + row('Year level', c.yearLevel) + '</div>' + blk('Credentials', c.credentials) + blk('Advocacy', c.advocacy) + blk('Campaign platform', c.platform),
      actions: [{ label: 'Close' }, { label: 'Edit', cls: C.btn, onClick: function (e, a) { a.close(); candForm(c); } }] });
  }
  var byId = function (arr, t) { return arr.find(function (x) { return x.id == t.dataset.id; }); };
  UI.actions({
    tab: function (t) { S.tab = t.dataset.t; S.page = 1; render(); },
    pg: function (t) { S.page = +t.dataset.p; render(); },
    'pl-add': function () { partyForm(); }, 'pl-edit': function (t) { partyForm(byId(S.parties, t)); },
    'pl-view': function (t) {
      var p = byId(S.parties, t), m = S.cands.filter(function (c) { return c.partyId === p.id; });
      UI.modal({ title: p.name, sub: p.course ? 'Course: ' + p.course : 'All Courses', size: 'max-w-lg', body: '<p class="text-sm text-muted-foreground">' + esc(p.description || 'No description.') + '</p><h3 class="mt-4 text-sm font-semibold text-foreground">Members (' + m.length + ')</h3><div class="mt-2 divide-y divide-border rounded-lg border border-border">' + (m.map(function (c) { return '<div class="flex justify-between px-4 py-2 text-sm"><span class="font-medium text-foreground">' + esc(c.name) + '</span><span class="text-muted-foreground">' + esc(posName(c.positionId)) + '</span></div>'; }).join('') || '<p class="p-4 text-sm text-muted-foreground">No candidates yet.</p>') + '</div>' });
    },
    'pl-del': async function (t) {
      var p = byId(S.parties, t), used = S.cands.some(function (c) { return c.partyId === p.id; });
      if (used) {
        if (!await UI.confirm({ title: 'Delete partylist?', message: 'Delete <b>' + esc(p.name) + '</b>? It has registered candidates, so its record is kept (marked Inactive) to preserve candidate data.', ok: 'Delete', danger: 1 })) return;
        p.status = 'Inactive'; await STI.save('parties', p);
      } else { if (!await UI.confirm({ title: 'Delete partylist?', message: 'Delete <b>' + esc(p.name) + '</b>?', ok: 'Delete', danger: 1 })) return; await STI.del('parties', p.id); }
      STI.log('Removed partylist ' + p.name, 'Partylist & Candidates'); load(); UI.toast('Done.', 'success');
    },
    'cd-add': function () { candForm(); }, 'cd-edit': function (t) { candForm(byId(S.cands, t)); }, 'cd-view': function (t) { viewCand(byId(S.cands, t)); },
    'cd-toggle': async function (t) { var c = byId(S.cands, t); c.status = c.status === 'Active' ? 'Inactive' : 'Active'; await STI.save('candidates', c); STI.log(c.status + ' candidate ' + c.name, 'Partylist & Candidates'); load(); },
    'cd-del': async function (t) {
      var c = byId(S.cands, t);
      if (hasVotes(c.id)) {
        if (!await UI.confirm({ title: 'Deactivate candidate?', message: '<b>' + esc(c.name) + '</b> already received votes, so the record is kept to preserve results and will be set to Inactive.', ok: 'Deactivate', danger: 1 })) return;
        c.status = 'Inactive'; await STI.save('candidates', c);
      } else { if (!await UI.confirm({ title: 'Delete candidate?', message: 'Delete <b>' + esc(c.name) + '</b>?', ok: 'Delete', danger: 1 })) return; await STI.del('candidates', c.id); }
      STI.log('Removed candidate ' + c.name, 'Partylist & Candidates'); load(); UI.toast('Done.', 'success');
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'cd-q') { S.q = e.target.value; S.page = 1; S._focus = 'cd-q'; render(); S._focus = null; }
    if (e.target.id === 'pl-q') { S.pq = e.target.value; S._focus = 'pl-q'; render(); S._focus = null; }
  });
  document.addEventListener('change', function (e) {
    var k = { fpos: 'fpos', fparty: 'fparty', fcourse: 'fcourse' }[e.target.name]; if (k && S.tab === 'cands' && !e.target.closest('[role=dialog]')) { S[k] = e.target.value; S.page = 1; render(); }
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
  window.STIPageInits['candidates.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
