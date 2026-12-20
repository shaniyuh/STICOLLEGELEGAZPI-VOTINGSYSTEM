/** Voter Management – all data from IndexedDB */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc;
  var S = { voters: [], courses: [], voted: {}, cands: [], parties: [], q: '', course: '', status: '', elig: '', sort: 'id', page: 1, per: 10, collapsed: {} };

  async function load() {
    var d = await Promise.all([STI.all('voters'), STI.all('courses'), STI.all('participation'), STI.all('candidates'), STI.all('parties')]);
    S.voters = d[0]; S.courses = d[1].sort(function (a, b) { return a.code.localeCompare(b.code); });
    S.voted = {}; d[2].forEach(function (p) { S.voted[p.voterId] = 1; });
    S.cands = d[3]; S.parties = d[4];
    render();
  }
  function name(v) { return v.lastName + ', ' + v.firstName + (v.middleName ? ' ' + v.middleName : ''); }
  function list() {
    var q = S.q.toLowerCase(), l = S.voters.filter(function (v) {
      return (!q || (v.id + ' ' + v.lastName + ' ' + v.firstName + ' ' + (v.middleName || '') + ' ' + v.course).toLowerCase().indexOf(q) >= 0) &&
        (!S.course || v.course === S.course) && (!S.status || v.status === S.status) && (!S.elig || v.eligibility === S.elig);
    });
    l.sort(function (a, b) {
      if (S.sort === 'id') return a.id.localeCompare(b.id);
      if (S.sort === 'new') return (b.createdAt || '').localeCompare(a.createdAt || '');
      if (S.sort === 'name') return a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);
      return a.course.localeCompare(b.course) || a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);
    });
    return l;
  }
  function rowHtml(v) {
    var hasVoted = !!S.voted[v.id];
    var voteBadge = hasVoted ? UI.badge('Voted', 'green') : UI.badge('Not Voted', 'gray');
    return '<tr class="border-b border-border"><td class="' + C.td + ' align-middle font-medium whitespace-nowrap">' + esc(v.id) + '</td><td class="' + C.td + ' align-middle break-words">' + esc(v.lastName) + '</td><td class="' + C.td + ' align-middle break-words">' + esc(v.firstName) + '</td><td class="' + C.td + ' align-middle break-words">' + esc(v.middleName || '—') + '</td><td class="' + C.td + ' align-middle whitespace-nowrap">' + esc(v.course) +
      '</td><td class="' + C.td + ' align-middle whitespace-nowrap font-mono">' + esc(v.zipCode || '—') + '</td><td class="px-5 py-3 align-middle whitespace-nowrap">' + UI.badge(v.status, v.status === 'Active' ? 'green' : 'gray') +
      '</td><td class="px-5 py-3 align-middle whitespace-nowrap">' + UI.badge(v.eligibility, (v.eligibility || '').toLowerCase() === 'eligible to vote' ? 'green' : 'amber') +
      '</td><td class="px-5 py-3 align-middle whitespace-nowrap">' + voteBadge + '</td><td class="px-5 py-3 align-middle whitespace-nowrap">' +
      ['view:View:text-foreground', 'edit:Edit:text-primary', 'del:Delete:text-destructive'].map(function (a) { a = a.split(':'); return '<button type="button" data-act="v-' + a[0] + '" data-id="' + esc(v.id) + '" class="mr-3 text-sm font-semibold hover:underline ' + a[2] + '">' + a[1] + '</button>'; }).join('') + '</td></tr>';
  }
  function table(rows) {
    return '<div class="overflow-x-auto"><table class="w-full min-w-[1400px] text-left text-sm" style="table-layout:fixed"><colgroup>' + ['11%','11%','11%','10%','7%','11%','9%','11%','9%','10%'].map(function (w) { return '<col style="width:' + w + '"/>'; }).join('') + '</colgroup><thead class="bg-muted text-xs text-muted-foreground"><tr>' +
      ['Voter Login', 'Last Name', 'First Name', 'Middle Name', 'Course', 'Credentials', 'Account Status', 'Eligibility', 'Voting Status', 'Action'].map(function (h) { return '<th class="' + C.th + ' align-middle">' + h + '</th>'; }).join('') +
      '</tr></thead><tbody class="divide-y divide-border text-foreground">' + rows.map(rowHtml).join('') + '</tbody></table></div>';
  }

  function render() {
    var l = list(), start = (S.page - 1) * S.per, pg = l.slice(start, start + S.per);
    if (start >= l.length && S.page > 1) { S.page = 1; return render(); }
    var h = UI.header({ eyebrow: 'Voter Accounts', title: 'Voter Management', sub: 'Manage authorized student voter accounts, courses, eligibility, and Credentials.',
      actions: '<button type="button" data-act="v-add" class="' + C.btn + '">' + UI.icon('plus', 'mr-1 text-lg') + 'Add Voter</button>' });
    var chips = '<button type="button" data-act="v-course" data-c="" class="min-h-11 whitespace-nowrap rounded-lg px-4 text-sm font-semibold ' + (!S.course ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground') + '">All Courses <span class="ml-1 text-xs opacity-80">(' + S.voters.length + ')</span></button>';
    S.courses.forEach(function (c) {
      var n = S.voters.filter(function (v) { return v.course === c.code; }).length;
      chips += '<button type="button" data-act="v-course" data-c="' + esc(c.code) + '" title="' + esc(c.name || '') + '" class="min-h-11 whitespace-nowrap rounded-lg px-4 text-sm font-semibold ' + (S.course === c.code ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground') + '">' + esc(c.code) + ' <span class="ml-1 text-xs opacity-80">(' + n + ')</span></button>';
    });
    h += '<section class="mt-6 ' + C.card + ' p-4"><div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><h2 class="text-lg font-heading font-semibold text-foreground">Course Directory</h2><p class="mt-1 text-xs text-muted-foreground">Select a course to filter voter accounts.</p></div>' +
      '<button type="button" data-act="c-manage" class="' + C.btn2 + '">' + UI.icon('settings') + 'Manage Courses</button></div>' +
      '<div class="mt-4 flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">' + (S.courses.length ? chips : '<p class="text-sm text-muted-foreground">No courses yet. Click “Manage Courses” to add your first course.</p>') + '</div></section>';
    h += '<section class="mt-5 ' + C.card + ' p-4"><div class="flex flex-col gap-3 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-2">' +
      '<label class="relative min-w-0 flex-1 sm:min-w-[12rem] sm:max-w-xs"><span class="sr-only">Search voters</span>' + UI.icon('search', 'absolute left-3 top-3 text-lg text-muted-foreground') +
      '<input id="v-q" type="search" value="' + esc(S.q) + '" placeholder="Search Voter Login, Last Name, First Name or Middle Name" class="min-h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"/></label>' +
      '<button type="button" data-act="v-clear" class="min-h-11 shrink-0 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-primary">' + UI.icon('refresh-cw', 'mr-1') + 'Clear Filters</button>' +
      '<div class="min-w-0 shrink-0 sm:w-36">' + UI.select('f-status', ['Active', 'Inactive'], S.status, 'All Statuses', C.flt) + '</div>' +
      '<div class="min-w-0 shrink-0 sm:w-40">' + UI.select('f-elig', ['Eligible to Vote', 'Not Eligible'], S.elig, 'All Eligibility', C.flt) + '</div>' +
      '<div class="min-w-0 shrink-0 sm:w-40">' + UI.select('f-sort', [{ v: 'id', l: 'Sort: Voter Login' }, { v: 'name', l: 'Sort: Last Name' }], S.sort, null, C.flt) + '</div>' +
      '</div></section>';

    var body;
    if (!S.voters.length) body = UI.empty('inbox', 'No registered voters yet', 'Click Add Voter to register the first one.', '<button type="button" data-act="v-add" class="mt-4 ' + C.btn + '">Add Voter</button>');
    else if (!l.length) body = UI.empty('inbox', 'No voters match the current filters', 'Clear the filters or add a voter.', '<button type="button" data-act="v-clear" class="mt-4 ' + C.btn + '">Clear Filters</button>');
    else {
      var inner = '';
      if (!S.course) {
        var groups = {}; l.forEach(function (v) { (groups[v.course] = groups[v.course] || []).push(v); });
        Object.keys(groups).sort().forEach(function (c) {
          var total = groups[c].length, col = S.collapsed[c];
          var slice = groups[c].slice(0); // all in group (pager applies at course list level differently)
          inner += '<div class="flex flex-wrap items-center justify-between gap-3 bg-secondary px-5 py-4"><div class="flex items-center gap-3"><button type="button" data-act="v-toggle" data-c="' + esc(c) + '" aria-label="Toggle ' + esc(c) + '" class="grid h-9 w-9 place-items-center rounded-lg bg-card text-foreground">' + UI.icon(col ? 'chevron-right' : 'chevron-down') + '</button><div><h3 class="text-sm font-semibold text-foreground">' + esc(c) + '</h3><p class="text-xs text-muted-foreground">' + total + ' student' + (total === 1 ? '' : 's') + ' · expand or collapse this course group</p></div></div><span class="text-sm text-muted-foreground">' + total + ' student' + (total === 1 ? '' : 's') + '</span></div>' + (col ? '' : table(groups[c]));
        });
      } else inner = table(pg);
      body = '<section class="mt-5 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div class="flex flex-col gap-2 border-b border-border p-5 md:flex-row md:items-center md:justify-between"><div><h2 class="text-lg font-heading font-semibold text-foreground">' + esc(S.course || 'All Courses') + '</h2><p class="mt-1 text-xs text-muted-foreground">' + l.length + ' registered voter' + (l.length === 1 ? '' : 's') + '.</p></div><p class="inline-flex items-center gap-2 text-sm font-semibold text-primary">' + UI.icon('users') + l.length + ' accounts</p></div>' +
        inner + UI.pager(S.page, l.length, S.per, 'voters') +
        '<div class="flex flex-wrap gap-2 border-t border-border bg-background px-5 py-4 sm:justify-end"><button type="button" data-act="v-csv" class="' + C.btn + '">' + UI.icon('download') + 'Export CSV</button><button type="button" data-act="v-print" class="' + C.btn2 + '">' + UI.icon('printer') + 'Print</button></div>' +
        '<div class="mx-5 mb-5 flex flex-col gap-2 rounded-lg border border-border bg-muted p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><div class="flex items-center gap-2">' + UI.icon('shield-check', 'text-base text-primary') + '<span>Authorized administrators only. Credentials are stored as salted hashes and are never decrypted.</span></div><span class="shrink-0 font-medium text-foreground">Sort: Voter Login · Newest</span></div></section>';
    }
    var focus = document.activeElement && document.activeElement.id;
    UI.main(h + body);
    if (focus === 'v-q') { var q = document.getElementById('v-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  /* ---------- add / edit / view ---------- */
  function form(v, isEdit) {
    var copts = S.courses.map(function (c) { return { v: c.code, l: c.code + (c.name ? ' – ' + c.name : '') }; });
    return '<form id="vf" class="grid gap-4 md:grid-cols-2" onsubmit="return false">' +
      UI.field('Voter Login', UI.input('id', v.id || '', 'inputmode="numeric" maxlength="11" placeholder="Enter Voter Login"'), isEdit ? { req: 1, hint: 'You can change the Voter Login (11 digits, starts with 02000).' } : { req: 1 }) +
      UI.field('Last Name', UI.input('lastName', v.lastName || '', 'placeholder="e.g. Cruz"'), { req: 1 }) +
      UI.field('First Name', UI.input('firstName', v.firstName || '', 'placeholder="e.g. Andrea"'), { req: 1 }) +
      UI.field('Middle Name', UI.input('middleName', v.middleName || '', 'maxlength="50" placeholder="e.g. Santos"'), { opt: 1 }) +
      '<div class="text-sm font-medium text-foreground md:col-span-2"><span>Credentials</span><div class="mt-2 flex flex-col gap-2 sm:flex-row"><div class="flex min-h-11 flex-1 items-center rounded-lg border border-input bg-muted px-3"><input id="zipv" type="text" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Credentials (6 digits)" value="' + esc(v.zipCode || '') + '" class="min-w-0 flex-1 bg-transparent font-mono text-sm text-foreground outline-none"/><button type="button" data-act="v-copy" aria-label="Copy Credentials" class="grid h-9 w-9 place-items-center rounded-md text-muted-foreground">' + UI.icon('copy') + '</button></div><button type="button" data-act="v-gen" class="min-h-11 rounded-lg border border-input bg-background px-4 text-sm font-semibold text-primary">' + UI.icon('refresh-cw', 'mr-1') + (isEdit ? 'Issue new Credentials' : 'Generate Credentials') + '</button></div></div>' +
      UI.field('Course', UI.select('course', copts, v.course || '', 'Select course'), { req: 1 }) +
      UI.field('Account Status', UI.select('status', ['Active', 'Inactive'], v.status || 'Active')) +
      UI.field('Eligibility', UI.select('eligibility', ['Eligible to Vote', 'Not Eligible'], v.eligibility || 'Eligible to Vote')) + '</form>';
  }
  async function openForm(v) {
    var isEdit = !!v; v = v || {};
    if (!S.courses.length) { UI.toast('Add at least one course first (Manage Courses).', 'error'); return manageCourses(); }
    var newZip = isEdit ? null : await STI.uniqueZip();
    var m = UI.modal({ title: isEdit ? 'Edit voter' : 'Add Voter', sub: isEdit ? 'Update voter details, Voter Login or Credentials.' : 'Register a student as an authorized voter.',
      body: form(Object.assign({}, v, newZip ? { zipCode: newZip } : {}), isEdit),
      actions: [{ label: 'Cancel' }, { label: isEdit ? 'Save changes' : 'Register Voter', cls: C.btn, onClick: function (el, api) { save(el, api, v, isEdit); } }] });
    m.el._zip = newZip || v.zipCode; m.el._newZip = !!newZip;
    window._vm = m.el;
  }
  async function save(el, api, old, isEdit) {
    var f = UI.vals(el.querySelector('#vf'));
    f.id = String(f.id || '').trim();
    var idChanged = isEdit && f.id !== old.id;
    if (!isEdit || idChanged) {
      if (!/^02000\d{6}$/.test(f.id)) return UI.toast('Voter Login must be 11 digits and start with 02000.', 'error');
      if (await STI.get('voters', f.id)) return UI.toast('This Voter Login is already registered.', 'error');
    }
    var zv = String((el.querySelector('#zipv') || {}).value || '').trim();
    if (!/^\d{6}$/.test(zv)) return UI.toast('Credentials must be exactly 6 digits.', 'error');
    var zipChanged = !isEdit || zv !== old.zipCode;
    if (zipChanged && S.voters.some(function (x) { return x.id !== old.id && x.zipCode === zv; })) return UI.toast('Those Credentials are already assigned to another voter.', 'error');
    if (!f.lastName || !f.firstName) return UI.toast('Last Name and First Name are required.', 'error');
    if (!f.course) return UI.toast('Please select a course.', 'error');
    f.middleName = (f.middleName || '').trim().replace(/\s+/g, ' ');
    if (f.middleName && !/^[A-Za-z][A-Za-z .'\-]*$/.test(f.middleName)) return UI.toast('Middle Name may only contain letters, spaces, hyphens, apostrophes and periods.', 'error');
    var rec = Object.assign({}, old, { id: f.id, lastName: f.lastName, firstName: f.firstName, middleName: f.middleName, course: f.course, status: f.status, eligibility: f.eligibility });
    if (zipChanged) { rec.zipCode = zv; rec.passwordHash = await STI.hashPassword(zv); }
    await STI.save('voters', rec);
    if (idChanged) {
      // keep voting history attached to the renamed login, then remove the old record
      var parts = (await STI.all('participation')).filter(function (p) { return p.voterId === old.id; });
      for (var p of parts) { await STI.del('participation', p.key); p.voterId = f.id; p.key = p.electionId + '|' + f.id; await STI.save('participation', p); }
      await STI.del('voters', old.id);
    }
    STI.log((isEdit ? 'Updated voter ' : 'Registered voter ') + rec.id, 'Voter Management');
    api.close(); await load();
    UI.toast(isEdit ? 'Voter updated.' : 'Voter added. Credentials: ' + rec.zipCode, 'success');
  }
  function view(v) {
    var row = function (a, b) { return '<div class="rounded-lg bg-muted p-3"><p class="text-xs text-muted-foreground">' + a + '</p><p class="mt-1 text-sm font-semibold text-foreground">' + esc(b) + '</p></div>'; };
    UI.modal({ title: name(v), sub: 'Voter Login ' + v.id, size: 'max-w-lg', body: '<div class="grid gap-3 sm:grid-cols-2">' + row('Voter Login', v.id) + row('Last Name', v.lastName) + row('First Name', v.firstName) + row('Middle Name', v.middleName || '—') + row('Course', v.course) + row('Credentials', v.zipCode) + row('Account Status', v.status) + row('Eligibility', v.eligibility) + row('Has voted', S.voted[v.id] ? 'Yes' : 'Not yet') + row('Registered', STI.fmtDT(v.createdAt)) + '</div>',
      actions: [{ label: 'Close' }, { label: 'Edit', cls: C.btn, onClick: function (e, a) { a.close(); openForm(v); } }] });
  }
  async function remove(v) {
    var hasVote = S.voted[v.id];
    if (hasVote) {
      if (!await UI.confirm({ title: 'Deactivate Voter?', message: '<b>' + esc(name(v)) + '</b> (' + esc(v.id) + ') already submitted a ballot, so the record is kept to preserve election history. The account will be set to <b>Inactive</b>.', ok: 'Deactivate', danger: 1, plain: 1 })) return;
      v.status = 'Inactive'; await STI.save('voters', v); STI.log('Deactivated voter ' + v.id, 'Voter Management');
      UI.toast('Voter deactivated (voting record preserved).', 'success');
    } else {
      if (!await UI.confirm({ title: 'Delete Voter?', message: 'You are about to delete <b>' + esc(name(v)) + '</b> (' + esc(v.id) + '). This deletion is permanent and cannot be undone.', ok: 'Delete', danger: 1, plain: 1 })) return;
      await STI.del('voters', v.id); STI.log('Deleted voter ' + v.id, 'Voter Management'); UI.toast('Voter deleted.', 'success');
    }
    load();
  }

  /* ---------- courses ---------- */
  function manageCourses() {
    function body() {
      return '<form id="cf" class="grid gap-3 sm:grid-cols-5" onsubmit="return false"><div class="sm:col-span-2">' + UI.input('code', '', 'placeholder="Course code e.g. BSIT"') + '</div><div class="sm:col-span-2">' + UI.input('name', '', 'placeholder="Course name (optional)"') +
        '</div><button type="button" data-act="c-add" class="mt-2 ' + C.btn + '">' + UI.icon('plus') + 'Add</button></form><div class="mt-4 divide-y divide-border rounded-lg border border-border">' +
        (S.courses.length ? S.courses.map(function (c) {
          var n = S.voters.filter(function (v) { return v.course === c.code; }).length;
          return '<div class="flex items-center justify-between gap-3 px-4 py-3"><div><p class="text-sm font-semibold text-foreground">' + esc(c.code) + '</p><p class="text-xs text-muted-foreground">' + esc(c.name || 'No description') + ' · ' + n + ' voter' + (n === 1 ? '' : 's') + '</p></div><div class="flex gap-3"><button type="button" data-act="c-edit" data-c="' + esc(c.code) + '" class="text-sm font-semibold text-primary hover:underline">Edit</button><button type="button" data-act="c-del" data-c="' + esc(c.code) + '" class="text-sm font-semibold text-destructive hover:underline">Delete</button></div></div>';
        }).join('') : '<p class="p-4 text-sm text-muted-foreground">No courses yet. Add your first course above.</p>') + '</div>';
    }
    var m = UI.modal({ title: 'Manage Courses', sub: 'Courses added here appear in voter, candidate and party list dropdowns.', body: body(), size: 'max-w-xl', actions: [{ label: 'Done' }] });
    window._cm = { m: m, refresh: function () { m.el.querySelector('[data-body]').innerHTML = body(); } };
  }
  UI.actions({
    'v-add': function () { openForm(); }, 'c-manage': function () { manageCourses(); },
    'v-edit': function (t) { openForm(S.voters.find(function (v) { return v.id === t.dataset.id; })); },
    'v-view': function (t) { view(S.voters.find(function (v) { return v.id === t.dataset.id; })); },
    'v-del': function (t) { remove(S.voters.find(function (v) { return v.id === t.dataset.id; })); },
    'v-course': function (t) { S.course = t.dataset.c; S.page = 1; render(); },
    'v-clear': function () { S.q = S.course = S.status = S.elig = ''; S.sort = 'id'; S.page = 1; render(); },
    'v-toggle': function (t) { S.collapsed[t.dataset.c] = !S.collapsed[t.dataset.c]; render(); },
    pg: function (t) { S.page = +t.dataset.p; render(); },
    'v-gen': async function () {
      var el = window._vm, z = await STI.uniqueZip(); el.querySelector('#zipv').value = z; UI.toast('New Credentials generated: ' + z, 'success');
    },
    'v-copy': function () { var z = window._vm.querySelector('#zipv').value; if (navigator.clipboard) navigator.clipboard.writeText(z).then(function () { UI.toast('Credentials copied.', 'success'); }); },
    'v-csv': async function () { if (S.voters.length && !await UI.confirmOutput({ title: 'Export CSV?', message: 'Download the registered voters list as a CSV file? Choose Cancel to stop and return to the Dashboard.', ok: 'Export CSV' })) return; exp('csv'); },
    'v-xlsx': function () { exp('xlsx'); },
    'v-print': function () { print(); },
    'c-add': async function () {
      var f = UI.vals(document.getElementById('cf')), code = f.code.toUpperCase().replace(/\s+/g, '');
      if (!code) return UI.toast('Enter a course code.', 'error');
      if (S.courses.some(function (c) { return c.code.toLowerCase() === code.toLowerCase(); })) return UI.toast('That course already exists.', 'error');
      await STI.save('courses', { code: code, name: f.name }); STI.log('Added course ' + code, 'Voter Management');
      await load(); window._cm.refresh(); UI.toast('Course added.', 'success');
    },
    'c-edit': async function (t) {
      var c = S.courses.find(function (x) { return x.code === t.dataset.c; });
      var n = prompt('Course name for ' + c.code + ':', c.name || ''); if (n == null) return;
      c.name = n.trim(); await STI.save('courses', c); STI.log('Edited course ' + c.code, 'Voter Management'); await load(); window._cm.refresh();
    },
    'c-del': async function (t) {
      var code = t.dataset.c, used = S.voters.some(function (v) { return v.course === code; }) || S.cands.some(function (c) { return c.course === code; }) || S.parties.some(function (p) { return p.course === code; });
      if (used) return UI.toast('Course ' + code + ' is in use by voters, candidates or party lists and cannot be deleted.', 'error');
      if (!await UI.confirm({ title: 'Delete course?', message: 'Delete course <b>' + esc(code) + '</b>?', ok: 'Delete', danger: 1 })) return;
      await STI.del('courses', code); STI.log('Deleted course ' + code, 'Voter Management'); await load(); window._cm.refresh();
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'v-q') { S.q = e.target.value; S.page = 1; render(); } });
  document.addEventListener('change', function (e) {
    var n = e.target.name; if (!/^f-/.test(n || '')) return;
    S[{ 'f-status': 'status', 'f-elig': 'elig', 'f-sort': 'sort' }[n]] = e.target.value; S.page = 1; render();
  });

  function exportRows() {
    var l = S.voters.slice().sort(function (a, b) { return a.course.localeCompare(b.course) || a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName); });
    return [['CREDENTIALS', 'LAST NAME', 'FIRST NAME', 'MIDDLE NAME', 'COURSE']].concat(l.map(function (v) { return [v.zipCode, v.lastName, v.firstName, v.middleName || '', v.course]; }));
  }
  function exp(kind) {
    if (!S.voters.length) return UI.toast('No registered voters to export.', 'error');
    var nm = 'Registered_Voters_' + new Date().toISOString().slice(0, 10);
    if (kind === 'csv') STI.csv(nm, exportRows()); else if (!STI.xlsx(nm, 'Voters', exportRows())) UI.toast('Excel library unavailable offline — CSV downloaded instead.');
    STI.log('Exported voters (' + kind.toUpperCase() + ')', 'Voter Management'); UI.toast('Exported ' + S.voters.length + ' voter(s).', 'success');
  }
  function print() {
    if (!S.voters.length) return UI.toast('No registered voters to print.', 'error');
    var r = exportRows(), head = r[0], rows = r.slice(1), ci = head.indexOf('COURSE'), groups = {}, order = [];
    rows.forEach(function (x) { var c = x[ci]; if (!groups[c]) { groups[c] = []; order.push(c); } groups[c].push(x); });
    order.sort(function (a, b) { return a.localeCompare(b); });
    var w = window.open('', '_blank'); if (!w) return UI.toast('Allow pop-ups to print.', 'error');
    var css = '@page{size:A4;margin:12mm}' +
      '*{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;font-size:11pt;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.course-page{break-before:page;page-break-before:always}.course-page:first-of-type{break-before:auto;page-break-before:auto}' +
      'table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}' +
      'th,td{border:1px solid #cbd5e1;padding:5px 8px;text-align:left;overflow-wrap:anywhere;word-break:break-word}th{background:#f1f5f9;white-space:nowrap;overflow-wrap:normal;word-break:normal;font-size:10pt;letter-spacing:0}' +
      'thead th.ttl{border:none;background:#fff;padding:0 0 6px;font-weight:400}.ttl h2{margin:0 0 2px;font-size:15pt}.ttl p{margin:0;font-size:10pt;color:#475569}';
    var cols = ['22%', '20%', '20%', '23%', '15%'];
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Registered Voters</title><style>' + css + '</style></head><body>';
    order.forEach(function (c) {
      var g = groups[c];
      html += '<section class="course-page"><table><colgroup>' + cols.map(function (x) { return '<col style="width:' + x + '">'; }).join('') + '</colgroup><thead>' +
        '<tr><th class="ttl" colspan="' + head.length + '"><h2>Voting System – Registered Voters</h2><p>Course: <b>' + esc(c) + '</b> · ' + g.length + ' voter' + (g.length === 1 ? '' : 's') + ' · Generated ' + esc(new Date().toLocaleString()) + '</p></th></tr>' +
        '<tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        g.map(function (x) { return '<tr>' + x.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></section>';
    });
    html += '<script>onload=function(){print()}<\/script></body></html>';
    w.document.write(html); w.document.close();
  }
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
  window.STIPageInits['voter_management.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
