/** Voter area: sign in, dashboard, candidates, cast, review, submit. All data from IndexedDB. */
(function () {
  'use strict';
  var esc = UI.esc, C = UI.C, page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  var MAP = { 'Voter Dashboard': 'voter_dashboard.html', 'Cast Your Vote': 'cast_your_vote.html', 'Meet the Candidates': 'meet_candidates.html',
    'Voting Instructions': 'voting_instruction.html', 'Review Your Ballot': 'review_your_ballot.html', 'Ballot Submitted': 'ballot_submission.html', 'Voter Sign In': 'voter_sign_in.html' };
  /* Shared voter design tokens – every voter panel uses these so buttons, cards and headings stay consistent. */
  var FOCUS = ' focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
  var V = {
    btn: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50' + FOCUS,
    btn2: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50' + FOCUS,
    back: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-secondary px-4 text-sm font-semibold text-primary transition hover:brightness-95' + FOCUS,
    card: 'rounded-2xl border border-border bg-card shadow-sm',
    field: 'min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground shadow-sm outline-none focus:ring-2 focus:ring-ring',
    pill: 'inline-flex max-w-full items-center truncate rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary'
  };
  /* Standard page heading: eyebrow, title, subtitle and optional action buttons (stack on mobile). */
  function pageHead(eyebrow, title, sub, actions) {
    return '<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div class="min-w-0"><p class="text-xs font-semibold uppercase tracking-wide text-primary">' + esc(eyebrow) + '</p><h1 class="mt-1 font-heading text-2xl font-bold text-foreground text-balance sm:text-3xl">' + esc(title) + '</h1>' + (sub ? '<p class="mt-1.5 max-w-2xl text-sm text-muted-foreground text-pretty">' + esc(sub) + '</p>' : '') + '</div>' + (actions ? '<div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">' + actions + '</div>' : '') + '</div>';
  }
  var sess = JSON.parse(sessionStorage.getItem('sti_voter') || 'null');
  var PUBLIC = ['index', 'voter_sign_in', 'voting_instruction'];

  function logout() { sessionStorage.removeItem('sti_voter'); sessionStorage.removeItem('sti_last'); var u = page === 'index' ? 'index.html' : '../../index.html'; window.STITransition ? STITransition.go(u) : (location.href = u); }
  function go(u) { window.STITransition ? STITransition.go(u) : (location.href = u); }
  function fmtRange(e) { return e ? STI.fmtDT(e.start) + ' – ' + STI.fmtDT(e.end) : 'No election scheduled'; }

  async function info() {
    var els = await STI.all('elections'), cur = STI.currentElection(els);
    if (cur && cur.status === 'draft') cur = null;
    return cur;
  }
  /* voter (optional): when given, course-specific positions (e.g. "BSIT Representative") are limited to the voter's own course. */
  async function ballotData(e, voter) {
    var d = await Promise.all([STI.all('positions'), STI.all('candidates'), STI.all('parties'), STI.all('courses')]), parties = {};
    d[1] = d[1].map(STI.normCand); // same field mapping as the Admin Dashboard
    d[2].forEach(function (p) { parties[p.id] = p.name; });
    // Same rule as the admin candidate form: an election with no explicit position list accepts every active position.
    var ids = (e.positionIds || []).length ? e.positionIds : d[0].slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (p) { return p.id; });
    var list = ids.map(function (id) { return d[0].find(function (p) { return p.id === id; }); }).filter(function (p) { return p && p.status === 'Active'; }).map(function (p) {
      var cs = d[1].filter(function (c) { return c.electionId === e.id && c.positionId === p.id && c.status === 'Active'; });
      return { p: p, cands: voter ? STI.allowedCands(p, cs, voter, d[3]) : cs };
    }).filter(function (x) { return x.cands.length; });
    return { list: list, parties: parties, allCands: d[1], positions: d[0] };
  }
  /* ---- fixed card grid with automatic pagination (same on Meet the Candidates and Cast Your Vote) ----
   * PER cards fill the grid slots of a page; the next candidates move to the next page. 6 = 3 columns x 2 rows (desktop). */
  var PER = 6, PG = {};
  function pagedGrid(key, items, cardFn) {
    var pages = Math.max(1, Math.ceil(items.length / PER)), page = Math.min(Math.max(1, PG[key] || 1), pages); PG[key] = page;
    var from = (page - 1) * PER, slice = items.slice(from, from + PER), cells = slice.map(cardFn);
    var btn = function (label, p, on, dis, aria) {
      return '<button type="button" data-act="vp" data-k="' + key + '" data-p="' + p + '"' + (dis ? ' disabled' : '') + (on ? ' aria-current="page"' : '') + (aria ? ' aria-label="' + aria + '"' : '') + ' class="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ' + (on ? 'bg-primary text-primary-foreground shadow-sm' : 'border border-border bg-card text-foreground hover:bg-muted') + FOCUS + '">' + label + '</button>';
    };
    var nums = ''; for (var i = 1; i <= pages; i++) if (pages <= 7 || Math.abs(i - page) < 2 || i === 1 || i === pages) nums += btn(i, i, i === page, false, 'Page ' + i);
    return '<div class="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">' + cells.join('') + '</div>' + (pages > 1 ?
      '<nav aria-label="Candidate pages" class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p class="text-sm text-muted-foreground">Showing ' + (from + 1) + '–' + (from + slice.length) + ' of ' + items.length + ' candidates</p><div class="flex flex-wrap items-center gap-2">' +
      btn('Previous', Math.max(1, page - 1), false, page <= 1) + nums + btn('Next', Math.min(pages, page + 1), false, page >= pages) + '</div></nav>' : '');
  }
  var party = function (B, c) { return c.partyId ? (B.parties[c.partyId] || 'Independent') : 'Independent'; };
  function avatar(c, cls) {
    if (c.photo) return '<img alt="' + esc(c.name) + '" src="' + c.photo + '" class="' + cls + ' shrink-0 rounded-xl object-cover"/>';
    return '<div class="' + cls + ' grid shrink-0 place-items-center rounded-xl bg-secondary text-lg font-bold text-primary">' + esc(c.name.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase()) + '</div>';
  }
  var dk = function (e) { return 'sti_draft_' + sess.id + '_' + e.id; };
  function draft(e) { try { return JSON.parse(localStorage.getItem(dk(e)) || '{}'); } catch (_) { return {}; } }
  function msgCard(ic, t, p, btn) {
    return '<section class="mt-6 ' + V.card + ' p-8 text-center sm:p-10">' + UI.icon(ic, 'text-4xl text-muted-foreground') + '<h2 class="mt-3 font-heading text-lg font-semibold text-foreground">' + esc(t) + '</h2><p class="mt-1 text-sm text-muted-foreground">' + esc(p) + '</p>' + (btn || '') + '</section>';
  }
  var backBtn = '<button type="button" data-go="voter_dashboard.html" class="mt-5 ' + V.back + '">' + UI.icon('arrow-left', 'text-lg') + 'Back to Dashboard</button>';

  /* ---- voting gate: returns {e, B, voted} or null (and renders message) ---- */
  async function gate() {
    var main = document.querySelector('main'), e = await info();
    var voter = await STI.get('voters', sess.id);
    if (!voter || voter.status !== 'Active') { sessionStorage.removeItem('sti_voter'); location.replace('voter_sign_in.html'); return null; }
    if (!e) { main.innerHTML = msgCard('vote', 'No election available', 'There is no election set up yet. Please check back later.', backBtn); return null; }
    var voted = await STI.get('participation', e.id + '|' + sess.id);
    return { e: e, voter: voter, voted: voted, ph: STI.phase(e) };
  }

  /* ---------------- pages ---------------- */
  async function fillPublic() {
    var e = await info(), ph = STI.phase(e), open = ph === 'OPEN', B = e ? await ballotData(e) : null;
    var nc = e ? (await STI.all('candidates')).filter(function (c) { return c.electionId === e.id && c.status === 'Active'; }).length : 0;
    var set = function (k, v) { document.querySelectorAll('[data-fill="' + k + '"]').forEach(function (n) { n.textContent = v; }); };
    set('badge', e ? (open ? 'OPEN FOR VOTING' : ph === 'SCHEDULED' ? 'OPENS SOON' : ph === 'PAUSED' ? 'VOTING PAUSED' : 'VOTING CLOSED') : 'NO ELECTION YET');
    set('title', e ? e.name.toUpperCase() : 'SCHOOL ELECTION'); set('period', e ? fmtRange(e) : 'Not scheduled yet');
    set('positions', B ? B.list.length : 0); set('candidates', nc); set('state', open ? 'Voting is open' : e ? 'Voting is not open' : 'No election yet');
  }

  async function signIn() {
    await fillPublic();
    var btns = document.querySelectorAll('button'), form = document.querySelector('form');
    async function doLogin(ev) {
      if (ev) ev.preventDefault();
      var ins = document.querySelectorAll('form input'), id = ins[0].value.trim(), pw = ins[1].value.trim();
      if (!id || !pw) return UI.toast('Enter your Voter Login and Credentials.', 'error');
      var r = await STI.voterLogin(id, pw);
      if (r.error) return UI.toast(r.error, 'error');
      STI.log('Voter signed in: ' + id, 'Voter Login'); UI.toast('Welcome, ' + r.voter.firstName + '!', 'success'); setTimeout(function () { go('voter_dashboard.html'); }, 350);
    }
    btns.forEach(function (b) {
      var t = b.textContent.trim().toLowerCase();
      if (t === 'login') { b.removeAttribute('data-uxm-link'); b.addEventListener('click', doLogin); }
      if (b.querySelector('[icon*="eye"]')) b.addEventListener('click', function () {
        var i = document.querySelectorAll('form input')[1], show = i.type === 'password';
        i.type = show ? 'text' : 'password';
        var ic = b.querySelector('iconify-icon'); if (ic) ic.setAttribute('icon', show ? 'lucide:eye-off' : 'lucide:eye');
        b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); b.setAttribute('aria-pressed', show ? 'true' : 'false');
      });
    });
    document.querySelectorAll('input').forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(e); }); });
    
  }

  async function dashboard() {
    var g = await gate(); if (!g) return; var e = g.e, B = await ballotData(e, g.voter), open = g.ph === 'OPEN';
    var can = open && !g.voted && STI.isEligible(g.voter) && B.list.length;
    var status = g.voted ? ['Ballot submitted', 'Thank you! Your ballot was submitted on ' + STI.fmtDT(g.voted.submittedAt) + '.', 'SUBMITTED', 'bg-tertiary text-white'] :
      !STI.isEligible(g.voter) ? ['Not Eligible', 'Your account is not marked eligible to vote. Please contact the election office.', 'NOT ELIGIBLE', 'bg-muted text-foreground'] :
      !open ? ['Voting is ' + (g.ph === 'SCHEDULED' ? 'not open yet' : g.ph.toLowerCase()), g.ph === 'SCHEDULED' ? 'Voting opens ' + STI.fmtDT(e.start) + '.' : 'You cannot cast a ballot right now.', g.ph, 'bg-muted text-foreground'] :
      !B.list.length ? ['Ballot not ready', 'No candidates have been registered yet.', 'WAITING', 'bg-muted text-foreground'] :
      ['Not yet submitted', 'You have not submitted your ballot yet. Your Selections stay private until you confirm them.', 'READY', 'bg-accent text-foreground'];
    var drafts = draft(e), done = B.list.filter(function (x) { return (drafts[x.p.id] || []).length; }).length;
    var main = document.querySelector('main');
    main.innerHTML = '<section class="rounded-2xl border border-border bg-secondary p-6 shadow-sm lg:p-8"><div class="grid items-center gap-6 lg:grid-cols-[1fr_auto]"><div><p class="mb-2 text-sm font-semibold text-primary">' + esc(e.name.toUpperCase()) + '</p><h1 class="font-heading text-2xl font-bold text-foreground text-balance sm:text-3xl">Welcome back, ' + esc(g.voter.firstName) + '!</h1><p class="mt-2 max-w-xl text-pretty text-muted-foreground">Your voice matters. Take a moment to review the candidates before casting your ballot.</p></div>' +
      '<div class="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"><div class="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-foreground">' + UI.icon('calendar') + '</div><div><p class="text-xs text-muted-foreground">Voting closes</p><p class="text-sm font-bold text-foreground">' + esc(STI.fmtDT(e.end)) + '</p></div></div></div></section>' +
      '<section class="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]"><div class="' + V.card + ' p-6"><div class="flex items-start justify-between gap-4"><div><div class="flex items-center gap-2 text-primary">' + UI.icon('shield-check') + '<p class="text-sm font-bold text-foreground">YOUR VOTING STATUS</p></div><h2 class="mt-4 font-heading text-lg font-semibold text-foreground">' + status[0] + '</h2><p class="mt-1 text-sm text-muted-foreground">' + status[1] + '</p></div><span class="rounded-full ' + status[3] + ' px-3 py-1 text-xs font-bold">' + status[2] + '</span></div>' +
      '<div class="mt-6 rounded-xl border border-border bg-background p-4"><div class="flex items-center justify-between text-sm"><span class="text-muted-foreground">Election progress</span><span class="font-bold text-foreground">' + (g.voted ? B.list.length + ' of ' + B.list.length : done + ' of ' + B.list.length) + ' positions selected</span></div><div class="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div class="h-2 rounded-full bg-primary" style="width:' + (B.list.length ? Math.round((g.voted ? B.list.length : done) / B.list.length * 100) : 0) + '%"></div></div><p class="mt-3 text-xs text-muted-foreground">You can review your choices before submitting.</p></div>' +
      '<div class="mt-6 flex flex-col gap-3 sm:flex-row"><button type="button" ' + (can ? 'data-go="cast_your_vote.html"' : 'disabled') + ' class="' + V.btn + ' flex-1">' + UI.icon('vote', 'text-lg') + (g.voted ? 'Ballot submitted' : 'Cast my vote') + '</button><button type="button" data-go="meet_candidates.html" class="' + V.btn2 + ' flex-1">' + UI.icon('users', 'text-lg') + 'View Candidates</button></div></div>' +
      '<aside class="' + V.card + ' p-6"><h2 class="font-heading text-lg font-semibold text-foreground">Election details</h2><dl class="mt-5 space-y-4">' +
      [['calendar', 'Election dates', fmtRange(e)], ['layers', 'Positions', B.list.length + ' position' + (B.list.length === 1 ? '' : 's') + ' on the ballot'], ['lock', 'Privacy reminder', 'Your candidate choices are private.']].map(function (x) { return '<div class="flex gap-3"><span class="text-primary">' + UI.icon(x[0], 'text-xl') + '</span><div><dt class="text-xs text-muted-foreground">' + x[1] + '</dt><dd class="text-sm font-semibold text-foreground">' + esc(x[2]) + '</dd></div></div>'; }).join('') + '</dl></aside></section>' +
      '<section class="mt-6 grid gap-4 md:grid-cols-2"><button type="button" data-go="voting_instruction.html" class="' + V.card + ' p-5 text-left transition hover:shadow-md' + FOCUS + '"><div class="flex items-center justify-between"><div class="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">' + UI.icon('circle-help', 'text-xl') + '</div>' + UI.icon('arrow-right') + '</div><h2 class="mt-4 font-heading text-lg font-semibold text-foreground">Voting Instructions</h2><p class="mt-1 text-sm text-muted-foreground">Read the simple steps before you begin.</p></button>' +
      '<div class="' + V.card + ' p-5"><div class="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-foreground">' + UI.icon('lightbulb', 'text-xl') + '</div><h2 class="mt-4 font-heading text-lg font-semibold text-foreground">Quick reminder</h2><p class="mt-1 text-sm text-muted-foreground">Once you submit your ballot, you cannot change your selections.</p></div></section>';
    set('badge', open);
    function set(k, o) { document.querySelectorAll('header span').forEach(function (s) { if (/OPEN FOR VOTING/.test(s.textContent)) s.textContent = o ? 'OPEN FOR VOTING' : g.ph; }); }
  }

  function profile(c, B) {
    if (!c) return UI.toast('This candidate is no longer available.', 'error');
    var blk = function (a, b) { return '<div class="mt-5"><h3 class="text-sm font-semibold text-foreground">' + a + '</h3><p class="mt-1.5 whitespace-pre-line text-sm text-muted-foreground">' + esc(b && String(b).trim() ? b : 'Not provided.') + '</p></div>'; };
    var row = function (a, b) { return '<div class="rounded-lg bg-muted p-3"><p class="text-xs text-muted-foreground">' + a + '</p><p class="mt-1 text-sm font-semibold text-foreground">' + esc(b && String(b).trim() ? b : '—') + '</p></div>'; };
    var pos = (B.positions || []).find(function (p) { return p.id === c.positionId; });
    UI.modal({ title: c.name, sub: (pos ? pos.name + ' · ' : '') + party(B, c), size: 'max-w-xl', body: '<div class="flex flex-col items-center py-2">' + avatar(c, 'h-36 w-36') + '</div>' +
      '<div class="mt-4 grid gap-3 sm:grid-cols-2">' + row('Full name', c.name) + row('Position', pos ? pos.name : '') + row('Partylist', party(B, c)) + row('Course', c.course) + row('Year level', c.yearLevel) + '</div>' +
      blk('Credentials', c.credentials) + blk('Advocacy', c.advocacy) + blk('Campaign platform', c.platform) });
  }
  /* Always open the profile from a fresh database read so admin edits show immediately. */
  async function openProfile(B, id) {
    if (!B.list.some(function (x) { return x.cands.some(function (c) { return String(c.id) === String(id); }); })) return UI.toast('This candidate is not on your ballot.', 'error');
    var fresh = await STI.get('candidates', +id), parties = await STI.all('parties'), poss = await STI.all('positions');
    B.parties = {}; parties.forEach(function (p) { B.parties[p.id] = p.name; }); B.positions = poss;
    profile(fresh ? STI.normCand(fresh) : B.allCands.find(function (c) { return c.id == id; }), B);
  }
  /* Re-render when the administrator changes candidates, partylists, positions or elections. */
  function liveRefresh(fn) {
    var t = null, run = function () { clearTimeout(t); t = setTimeout(function () { if (!document.querySelector('[role=dialog]')) fn(); }, 250); };
    STI.onChange(run);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) run(); });
    window.addEventListener('focus', run);
  }

  /* Candidate card used by Meet the Candidates (photo, name, partylist, course · year level, slogan, View Profile). */
  function candCard(c, B, posName) {
    var sub = [c.course, c.yearLevel].filter(Boolean).join(' · ');
    var slogan = c.advocacy && String(c.advocacy).trim();
    return '<article class="flex h-full flex-col ' + V.card + ' p-5 transition hover:shadow-md"><div class="flex items-start gap-4">' + avatar(c, 'h-20 w-20') +
      '<div class="min-w-0 flex-1"><h3 class="font-semibold leading-snug text-foreground">' + esc(c.name) + '</h3><p class="mt-0.5 text-xs font-medium text-muted-foreground">' + esc(posName) + '</p><div class="mt-2"><span class="' + V.pill + '">' + esc(party(B, c)) + '</span></div>' +
      '<p class="mt-2 text-sm text-muted-foreground">' + esc(sub || '—') + '</p></div></div>' +
      '<p class="mt-4 line-clamp-2 min-h-10 text-sm italic ' + (slogan ? 'text-foreground/80' : 'text-muted-foreground') + '">' + esc(slogan || 'No slogan provided.') + '</p>' +
      '<button type="button" data-act="m-view" data-id="' + c.id + '" class="' + V.btn2 + ' mt-4 w-full">View Profile ' + UI.icon('arrow-right') + '</button></article>';
  }

  async function meet() {
    var g = await gate(); if (!g) return; var B = await ballotData(g.e, g.voter), main = document.querySelector('main'), f = { q: '', pos: '' };
    async function reload() { var g2 = await gate(); if (!g2) return; g = g2; B = await ballotData(g.e, g.voter); draw(); }
    function draw() {
      var q = f.q.trim().toLowerCase(), canVote = g.ph === 'OPEN' && !g.voted;
      var head = pageHead(g.e.name, 'Meet the candidates', 'Read each profile before you vote.' + (g.voter.course ? ' Representative candidates shown are for your course (' + g.voter.course + ').' : ''), canVote ? '<button type="button" data-go="cast_your_vote.html" class="' + V.btn + '">' + UI.icon('vote', 'text-lg') + 'Start Voting</button>' : '');
      if (!B.list.length) return main.innerHTML = head + msgCard('users', 'No candidates available', 'Candidates have not been registered for this election yet.', '');
      var h = head + '<div class="mb-6 grid gap-3 ' + V.card + ' p-4 sm:grid-cols-[1fr_16rem]"><label class="relative block"><span class="sr-only">Search candidate</span>' + UI.icon('search', 'absolute left-3 top-3 text-lg text-muted-foreground') + '<input id="m-q" type="search" value="' + esc(f.q) + '" placeholder="Search candidate, partylist or course" class="' + V.field + ' pl-10"/></label>' +
        '<div>' + UI.select('m-pos', B.list.map(function (x) { return { v: x.p.id, l: x.p.name }; }), f.pos, 'All positions', V.field) + '</div></div>';
      var shown = 0;
      B.list.forEach(function (x) {
        if (f.pos && String(x.p.id) !== f.pos) return;
        var cs = x.cands.filter(function (c) { return !q || [c.name, party(B, c), c.course, c.yearLevel, x.p.name].join(' ').toLowerCase().indexOf(q) >= 0; }); if (!cs.length) return; shown++;
        h += '<section class="mb-8"><div class="mb-3 flex items-center justify-between gap-3 border-b border-border pb-2"><h2 class="font-heading text-lg font-semibold text-foreground">' + esc(x.p.name) + '</h2><span class="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">' + cs.length + ' candidate' + (cs.length === 1 ? '' : 's') + '</span></div>' +
          pagedGrid('m' + x.p.id, cs, function (c) { return candCard(c, B, x.p.name); }) + '</section>';
      });
      if (!shown) h += msgCard('search', 'No candidates match your search', 'Try a different name or choose another position.', '');
      main.innerHTML = h;
      var q2 = document.getElementById('m-q'); if (f._f) { q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); f._f = 0; }
    }
    draw();
    document.addEventListener('input', function (e) { if (e.target.id === 'm-q') { f.q = e.target.value; f._f = 1; PG = {}; draw(); } });
    document.addEventListener('change', function (e) { if (e.target.name === 'm-pos') { f.pos = e.target.value; PG = {}; draw(); } });
    UI.actions({ 'm-view': function (t) { openProfile(B, t.dataset.id); }, vp: function (t) { PG[t.dataset.k] = +t.dataset.p; draw(); } });
    liveRefresh(reload);
  }

  async function cast() {
    var g = await gate(); if (!g) return; var main = document.querySelector('main'), foot = document.querySelector('footer');
    var why = g.voted ? 'You have already submitted your ballot. Each voter may vote only once.' : !STI.isEligible(g.voter) ? 'Your account is not eligible to vote.' : g.ph !== 'OPEN' ? 'Voting is not open right now (' + g.ph.toLowerCase() + ').' : '';
    if (why) { if (foot) foot.style.display = 'none'; return main.innerHTML = msgCard('lock', 'Voting unavailable', why, backBtn); }
    var B = await ballotData(g.e, g.voter), d = draft(g.e);
    if (!B.list.length) { if (foot) foot.style.display = 'none'; return main.innerHTML = msgCard('users', 'No candidates available', 'The ballot is not ready yet.', backBtn); }
    function save() { localStorage.setItem(dk(g.e), JSON.stringify(d)); }
    var h = '<div class="mb-7"><div class="mb-6 flex w-full flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm"><span class="flex items-center gap-2 font-semibold text-tertiary"><span class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-tertiary text-xs font-bold">1</span>Select Candidates</span><span class="h-px w-8 sm:w-10 bg-tertiary"></span><span class="flex items-center gap-2 text-muted-foreground"><span class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-border text-xs font-bold">2</span><span class="max-sm:sr-only">Review Ballot</span></span><span class="h-px w-8 sm:w-10 bg-border"></span><span class="flex items-center gap-2 text-muted-foreground"><span class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-border text-xs font-bold">3</span><span class="max-sm:sr-only">Confirm Submission</span></span></div><h1 class="font-heading text-2xl font-bold text-foreground sm:text-3xl">Cast Your Vote</h1><p class="mt-2 text-muted-foreground">Choose your candidates carefully. Review your choices before submitting.</p></div>' +
      '<section class="mb-7 flex flex-col gap-4 rounded-2xl border border-border bg-secondary p-5 shadow-sm md:flex-row md:items-center md:justify-between"><div class="flex items-center gap-3"><div class="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">' + UI.icon('shield-check', 'text-xl') + '</div><div><p class="font-heading font-semibold text-secondary-foreground">' + esc(g.e.name) + '</p><p class="text-sm text-muted-foreground">' + B.list.length + ' position' + (B.list.length === 1 ? '' : 's') + ' · Your choices stay private</p></div></div><div class="flex items-center gap-2 text-sm font-semibold text-secondary-foreground">' + UI.icon('circle-alert') + 'Positions left blank count as abstain</div></section><section>';
    var cardCls = function (on) { return 'flex h-full cursor-pointer flex-col rounded-2xl p-5 shadow-sm transition hover:shadow-md ' + (on ? 'border-2 border-primary bg-secondary' : 'border border-border bg-card'); };
    var selOf = function (x) { return (d[x.p.id] || []).filter(function (id) { return x.cands.some(function (c) { return c.id === id; }); }); };
    function body(x) {
      var lim = Math.max(1, +x.p.limit || 1), sel = selOf(x);
      return pagedGrid('c' + x.p.id, x.cands, function (c) {
        var on = sel.indexOf(c.id) >= 0;
        return '<label class="' + cardCls(on) + '"><div class="flex items-start justify-between gap-3"><div class="flex min-w-0 gap-3">' + avatar(c, 'h-16 w-16') + '<div class="min-w-0"><p class="font-semibold leading-snug text-foreground">' + esc(c.name) + '</p><div class="mt-1"><span class="' + V.pill + '">' + esc(party(B, c)) + '</span></div><p class="mt-1 text-xs text-muted-foreground">' + esc([c.course, c.yearLevel].filter(Boolean).join(' · ')) + '</p></div></div><input type="' + (lim > 1 ? 'checkbox' : 'radio') + '" name="p' + x.p.id + '" value="' + c.id + '" ' + (on ? 'checked' : '') + ' class="mt-1 h-5 w-5 shrink-0 accent-primary"/></div><p class="mt-3 line-clamp-2 min-h-10 text-sm italic text-muted-foreground">' + esc((c.advocacy && String(c.advocacy).trim()) || 'No slogan provided.') + '</p><button type="button" data-act="c-prof" data-id="' + c.id + '" class="' + V.btn2 + ' mt-3 w-full">View Profile ' + UI.icon('arrow-right') + '</button></label>';
      });
    }
    B.list.forEach(function (x) {
      var lim = Math.max(1, +x.p.limit || 1);
      h += '<article data-pos="' + x.p.id + '" class="mb-8"><div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><h2 class="font-heading text-lg font-semibold text-foreground">' + esc(x.p.name) + '</h2><p class="mt-1 text-sm text-muted-foreground">Choose up to ' + lim + ' candidate' + (lim > 1 ? 's' : '') + '.</p></div><span data-count class="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">' + selOf(x).length + ' of ' + lim + ' selected</span></div><div data-body class="mt-3">' + body(x) + '</div></article>';
    });
    main.innerHTML = h + '</section>';
    main.addEventListener('change', function (e) {
      var inp = e.target; if (inp.tagName !== 'INPUT') return;
      var art = inp.closest('article'), pid = art.dataset.pos, x = B.list.find(function (y) { return String(y.p.id) === pid; }), lim = Math.max(1, +x.p.limit || 1), id = +inp.value, cur = selOf(x);
      if (lim === 1) cur = inp.checked ? [id] : [];
      else if (inp.checked) { if (cur.length >= lim) { inp.checked = false; return UI.toast('You can choose up to ' + lim + ' candidate' + (lim > 1 ? 's' : '') + ' for ' + x.p.name + '.', 'error'); } if (cur.indexOf(id) < 0) cur.push(id); }
      else cur = cur.filter(function (v) { return v !== id; });
      d[pid] = cur; save();
      art.querySelector('[data-count]').textContent = cur.length + ' of ' + lim + ' selected';
      art.querySelectorAll('label').forEach(function (l) { l.className = cardCls(l.querySelector('input').checked); });
    });
    UI.actions({ vp: function (t) {
      var k = t.dataset.k, art = main.querySelector('article[data-pos="' + k.slice(1) + '"]'), x = art && B.list.find(function (y) { return 'c' + y.p.id === k; });
      if (!x) return; PG[k] = +t.dataset.p; art.querySelector('[data-body]').innerHTML = body(x);
    } });
    UI.actions({ 'c-prof': function (t, ev) { ev.preventDefault(); openProfile(B, t.dataset.id); } });
    if (foot) foot.querySelectorAll('button').forEach(function (b) { if (/save and continue/i.test(b.textContent)) b.addEventListener('click', function () { save(); UI.toast('Selections saved. You can continue later.', 'success'); }, true); });
  }

  async function review() {
    var g = await gate(); if (!g) return; var main = document.querySelector('main');
    var why = g.voted ? 'You have already submitted your ballot.' : g.ph !== 'OPEN' ? 'Voting is not open right now.' : !STI.isEligible(g.voter) ? 'Your account is not eligible to vote.' : '';
    if (why) return main.innerHTML = msgCard('lock', 'Voting unavailable', why, backBtn);
    var B = await ballotData(g.e, g.voter), d = draft(g.e), sel = {}, count = 0;
    var rows = B.list.map(function (x) {
      var ids = (d[x.p.id] || []).filter(function (id) { return x.cands.some(function (c) { return c.id === id; }); }); if (ids.length) { sel[x.p.id] = ids; count++; }
      var names = ids.map(function (id) { return x.cands.find(function (c) { return c.id === id; }); });
      return '<div class="flex items-center gap-4 p-5"><div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">' + UI.icon(names.length ? 'user-check' : 'x', 'text-xl') + '</div><div class="flex-1"><p class="text-xs font-semibold text-muted-foreground">' + esc(x.p.name.toUpperCase()) + '</p>' +
        (names.length ? names.map(function (c) { return '<p class="font-semibold text-foreground">' + esc(c.name) + '</p><p class="text-sm text-muted-foreground">' + esc(party(B, c)) + '</p>'; }).join('') : '<p class="font-semibold text-muted-foreground">No selection (abstain)</p>') + '</div>' + UI.badge(names.length ? 'Selected' : 'Abstain', names.length ? 'green' : 'gray') + '</div>';
    }).join('');
    main.innerHTML = '<div class="mb-6 flex w-full flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm"><span class="flex items-center gap-2 text-muted-foreground"><span class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-tertiary bg-tertiary text-xs font-bold text-white">1</span><span class="max-sm:sr-only">Select Candidates</span></span><span class="h-px w-8 sm:w-10 bg-tertiary"></span><span class="flex items-center gap-2 font-semibold text-tertiary"><span class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-tertiary text-xs font-bold">2</span>Review Ballot</span><span class="h-px w-8 sm:w-10 bg-border"></span><span class="flex items-center gap-2 text-muted-foreground"><span class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-border text-xs font-bold">3</span><span class="max-sm:sr-only">Confirm Submission</span></span></div><div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 class="font-heading text-2xl font-bold text-foreground sm:text-3xl">Review Your Ballot</h1><p class="mt-1 text-muted-foreground">Check your choices before submitting your private ballot.</p></div></div>' +
      '<section class="mb-6 flex gap-3 rounded-2xl border border-border bg-accent p-5 shadow-sm"><span class="text-foreground">' + UI.icon('triangle-alert', 'text-xl') + '</span><div><h2 class="font-heading font-semibold text-foreground">Your submission is final</h2><p class="text-sm text-foreground/80">Once your ballot is submitted, you cannot change your selections. Your candidate choices remain private.</p></div></section>' +
      '<section class="overflow-hidden ' + V.card + '"><div class="flex items-center justify-between border-b border-border p-5"><div><h2 class="font-heading text-lg font-semibold text-foreground">Your Selections</h2><p class="text-sm text-muted-foreground">' + esc(g.e.name) + ' · ' + count + ' of ' + B.list.length + ' positions selected</p></div>' + UI.badge(count ? 'Ready to submit' : 'Nothing selected', count ? 'green' : 'amber') + '</div><div class="divide-y divide-border">' + rows + '</div></section>' +
      '<div class="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end"><button type="button" data-go="cast_your_vote.html" class="' + V.btn2 + '">Edit Selections</button><button type="button" data-act="submit" ' + (count ? '' : 'disabled') + ' class="' + V.btn + '">Confirm and Submit</button></div><p class="mt-4 text-center text-xs text-muted-foreground">Your ballot is confidential and securely handled.</p>';
    UI.actions({ submit: async function (t) {
      if (!await UI.confirm({ title: 'Submit your ballot?', message: 'This is final. You will not be able to change your selections.', ok: 'Submit ballot' })) return;
      t.disabled = true;
      try {
        var r = await STI.cast(sess.id, sess.course, g.e.id, sel); localStorage.removeItem(dk(g.e)); sessionStorage.setItem('sti_last', JSON.stringify(r));
        STI.log('Ballot submitted by voter ' + sess.id, 'Voting'); go('ballot_submission.html');
      } catch (err) { t.disabled = false; UI.toast(err.message || 'Could not submit ballot.', 'error'); }
    } });
  }

  async function submitted() {
    var e = await info(), last = JSON.parse(sessionStorage.getItem('sti_last') || 'null');
    var rec = last || (e && await STI.get('participation', e.id + '|' + sess.id));
    if (!rec) return location.replace('voter_dashboard.html');
    var vals = document.querySelectorAll('main p'), when = rec.submittedAt;
    vals.forEach(function (p) {
      var prev = p.previousElementSibling, t = prev ? prev.textContent.trim() : '';
      if (t === 'SUBMITTED ON') p.textContent = new Date(when).toLocaleString('en-PH', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
      if (t === 'CONFIRMATION REFERENCE') p.textContent = rec.reference;
    });
    document.querySelectorAll('main p').forEach(function (p) { if (/successfully submitted for/.test(p.textContent)) p.textContent = 'Your ballot has been successfully submitted for ' + (e ? e.name : 'the election') + '.'; });
  }

  function resolve(key) {
    var root = page === 'index';
    if (key === 'Welcome') return root ? 'index.html' : '../../index.html';
    if (key === 'Admin Sign In') return 'pages/admin/admin_sign_in.html';
    return MAP[key] ? (root ? 'pages/voter/' : '') + MAP[key] : null;
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]');
    if (g && !g.disabled) { e.preventDefault(); return go(root0(g.dataset.go)); }
    var l = e.target.closest('[data-uxm-link]'); if (!l) return;
    e.preventDefault();
    var txt = (l.textContent || '').toLowerCase(), key = l.getAttribute('data-uxm-link');
    if (txt.indexOf('log out') >= 0 || (key === 'Welcome' && !l.querySelector('p') && l.querySelector('[icon*="log-out"]'))) return logout();
    var u = resolve(key); if (u) go(u);
  });
  function root0(u) { return page === 'index' ? 'pages/voter/' + u : u; }

  document.addEventListener('DOMContentLoaded', function () {
    // Global theme: follow Welcome-page preference on every voter page
    if (window.UI && UI.applySettings) UI.applySettings().catch(function () {});
    else if (window.UI && UI.applyTheme) UI.applyTheme(UI.getTheme ? UI.getTheme() : 'light');
    if (page === 'index' || page === 'voting_instruction') { fillPublic(); return; }
    if (page === 'voter_sign_in') return signIn();
    if (!sess) return location.replace('voter_sign_in.html');
    ({ voter_dashboard: function () { return dashboard().then(function () { liveRefresh(dashboard); }); }, meet_candidates: meet, cast_your_vote: cast, review_your_ballot: review, ballot_submission: submitted })[page]();
  });
})();
