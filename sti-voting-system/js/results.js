/** Results – tallied from actual recorded ballots only. Blue accent #2563EB (matches rest of dashboard). */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc, G = '#2563EB', GD = '#1e40af';
  var S = { elecs: [], id: null, r: null, pos: '' };

  async function load() {
    S.elecs = (await STI.all('elections')).sort(function (a, b) { return b.id - a.id; });
    var q = +new URLSearchParams(location.search).get('e');
    if (!S.id) S.id = (S.elecs.find(function (e) { return e.id === q; }) || STI.currentElection(S.elecs) || {}).id || null;
    S.r = S.id ? await STI.results(S.id) : null; render();
  }
  function card(ic, label, val) {
    return '<div class="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm"><div class="absolute inset-x-0 top-0 h-1.5 rounded-t-xl" style="background:' + G + '"></div><div class="grid h-10 w-10 place-items-center rounded-xl" style="background:rgba(37,99,235,.14);color:' + G + '">' + UI.icon(ic, 'text-xl') + '</div><p class="mt-4 text-sm text-muted-foreground">' + label + '</p><p class="mt-1 text-2xl font-heading font-bold text-foreground">' + val + '</p></div>';
  }
  function bar(p, color) { return '<div class="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full" style="width:' + p + '%;background:' + (color || G) + '"></div></div>'; }
  function rankColor(rank) {
    var map = { 1: '#1d3557', 2: '#457b9d', 3: '#0096c7', 4: '#48cae4', 5: '#48cae4' };
    return map[rank] || '#48cae4';
  }

  function render() {
    var r = S.r, ph = r ? STI.phase(r.election) : 'NONE';
    var acts = r ? '<button type="button" data-act="r-csv" class="' + C.btn + '">' + UI.icon('download') + 'Export CSV</button><button type="button" data-act="r-print" class="' + C.btn2 + '">' + UI.icon('printer') + 'Print</button>' : '';
    var h = UI.header({ eyebrow: 'Election Results', title: 'Results', actions: acts + '<a href="election.html" class="' + C.btn + '">' + UI.icon('settings') + 'Election Controls</a>' });
    if (!S.elecs.length) return UI.main(h + '<div class="mt-6">' + UI.empty('chart-bar', 'No Election Results Available', 'Create an election and collect votes to see results here.', '<a href="election.html" class="mt-4 ' + C.btn + '">Go to Elections</a>') + '</div>');
    h += '<section class="mt-6"><div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div class="flex flex-wrap items-center gap-2"><h2 class="text-lg font-heading font-semibold text-foreground">' + esc(r.election.name) + '</h2>' + UI.badge(ph, ph === 'OPEN' ? 'green' : ph === 'CLOSED' || ph === 'ENDED' ? 'red' : 'gray') + '</div>' +
      '<div class="grid gap-2 sm:grid-cols-2 md:w-[28rem]">' + UI.select('elec', S.elecs.map(function (e) { return { v: e.id, l: e.name }; }), S.id, null, C.flt) + UI.select('rpos', r.positions.map(function (p) { return { v: p.id, l: p.name }; }), S.pos, 'All Positions', C.flt) + '</div></div>';
    h += '<div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">' + card('users', 'Eligible Voters', r.eligible) + card('circle-check', 'Ballots Submitted', r.voted) + card('activity', 'Voter Participation', r.rate + '%') +
      card('layers', 'Positions Decided', r.final ? r.decided + ' <span class="text-sm font-medium text-muted-foreground">of ' + r.positions.length + '</span>' : '— <span class="text-sm font-medium text-muted-foreground">after the election closes</span>') + '</div>';
    var ps = r.positions.filter(function (p) { return !S.pos || String(p.id) === S.pos; });
    h += '<div class="mt-6 grid gap-6 xl:grid-cols-3"><div class="space-y-4 xl:col-span-2"><div><h2 class="text-lg font-heading font-semibold text-foreground">Vote Totals by Position</h2><p class="mt-1 text-xs text-muted-foreground">Counts come from ballots recorded in the system.' + (r.final ? '' : ' Winners are decided only after the election is closed.') + '</p></div>';
    if (!r.positions.length) h += UI.empty('inbox', 'No positions in this election', 'Edit the election and select its positions.');
    else if (!r.voted) h += UI.empty('chart-bar', 'No Election Results Available', 'No ballots have been submitted for this election yet.') + ps.map(posBlock).join('');
    else h += ps.map(posBlock).join('');
    h += '</div><div class="space-y-4"><div class="' + C.card + '"><h2 class="text-lg font-heading font-semibold text-foreground">Turnout by Course</h2><p class="mt-1 text-xs text-muted-foreground">' + r.voted + ' of ' + r.eligible + ' eligible voters</p><div class="mt-4 space-y-4">' +
      (r.byCourse.length ? r.byCourse.map(function (c) { var pc = c.eligible ? Math.round(c.voted / c.eligible * 100) : 0; return '<div><div class="flex justify-between text-sm"><span class="font-medium text-foreground">' + esc(c.code) + '</span><span class="text-muted-foreground">' + c.voted + ' / ' + c.eligible + '</span></div>' + bar(pc) + '</div>'; }).join('') : '<p class="text-sm text-muted-foreground">No courses yet.</p>') +
      '</div></div><div class="' + C.card + ' flex gap-3"><span style="color:' + GD + '">' + UI.icon('shield-check', 'text-xl') + '</span><div><h2 class="text-sm font-semibold text-foreground">Privacy Protected</h2><p class="mt-1 text-xs text-muted-foreground">Results are aggregated by position. Individual ballot selections are never shown to administrators.</p></div></div></div></div></section>';
    UI.main(h);
  }
  function posBlock(p) {
    return '<div class="' + C.card + '"><div class="flex items-start justify-between gap-3"><div><h3 class="font-semibold text-foreground">' + esc(p.name) + '</h3><p class="text-xs text-muted-foreground">' + p.ballots + ' ballot' + (p.ballots === 1 ? '' : 's') + ' with a selection · ' + p.limit + ' seat' + (p.limit > 1 ? 's' : '') + '</p></div>' + (!S.r.final ? UI.badge(p.total ? 'In Progress' : 'No Votes', 'gray') : p.decided ? UI.badge('Decided', 'green') : UI.badge(p.total ? 'Tie / undecided' : 'No Votes', 'gray')) + '</div><div class="mt-4 space-y-4">' +
      (p.rows.length ? p.rows.map(function (c) {
        return '<div><div class="flex flex-wrap items-center justify-between gap-2 text-sm"><span class="font-medium text-foreground">' + c.rank + '. ' + esc(c.name) + ' <span class="text-xs font-normal text-muted-foreground">' + esc(c.party) + '</span> ' + (c.result === 'Winner' ? '<span class="ml-1 rounded-full px-2 py-0.5 text-xs font-bold" style="background:#2DC653;color:#FFFFFF">WINNER</span>' : c.result === 'Tie' ? UI.badge('TIE', 'amber') : '') + '</span><span class="text-muted-foreground">' + c.votes + ' vote' + (c.votes === 1 ? '' : 's') + ' · ' + c.percent + '%</span></div>' + bar(c.percent, rankColor(c.rank)) + '</div>';
      }).join('') : '<p class="text-sm text-muted-foreground">No candidates registered for this position.</p>') + '</div></div>';
  }
  function rows() {
    var r = S.r, out = [['Election', 'Position', 'Rank', 'Candidate', 'Party List', 'Course', 'Votes', 'Percentage', 'Result']];
    r.positions.forEach(function (p) { p.rows.forEach(function (c) { out.push([r.election.name, p.name, c.rank, c.name, c.party, c.course, c.votes, c.percent + '%', c.result || (!r.final ? (c.votes ? 'In Progress' : 'No Votes') : c.votes ? 'Not elected' : 'No Votes')]); }); });
    return out;
  }
  function guard() { if (!S.r || rows().length < 2) { UI.toast('No Election Results Available to export.', 'error'); return false; } return true; }
  function fname() { return 'Election_Results_' + S.r.election.name.replace(/[^\w]+/g, '_') + '_' + new Date().toISOString().slice(0, 10); }
  UI.actions({
    'r-csv': async function () { if (!guard()) return; if (!await UI.confirmOutput({ title: 'Export CSV?', message: 'Download the election results as a CSV file? Choose Cancel to stop and return to the Dashboard.', ok: 'Export CSV' })) return; { STI.csv(fname(), rows()); STI.log('Exported results (CSV)', 'Results'); UI.toast('Results exported.', 'success'); } },
    'r-xlsx': function () { if (guard()) { if (!STI.xlsx(fname(), 'Results', rows())) UI.toast('Excel library unavailable offline — CSV downloaded instead.'); STI.log('Exported results (Excel)', 'Results'); } },
    'r-print': async function () {
      if (!guard()) return;
      var r = rows(), w = window.open('', '_blank'); if (!w) return UI.toast('Allow pop-ups to print.', 'error');
      w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Results</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Inter,Arial,sans-serif;font-size:11pt}table{width:100%;border-collapse:collapse}thead{display:table-header-group}th,td{border:1px solid #cbd5e1;padding:5px 8px;text-align:left}th{background:#dbeafe}</style></head><body><h2>' + esc(S.r.election.name) + ' – Election Results</h2><p>Generated ' + new Date().toLocaleString() + ' · Eligible ' + S.r.eligible + ' · Ballots ' + S.r.voted + ' · Participation ' + S.r.rate + '%</p><table><thead><tr>' + r[0].map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + r.slice(1).map(function (x) { return '<tr>' + x.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table><script>onload=function(){print()}<\/script></body></html>'); w.document.close();
    }
  });
  document.addEventListener('change', async function (e) {
    if (e.target.name === 'elec') { S.id = +e.target.value; S.pos = ''; S.r = await STI.results(S.id); render(); }
    if (e.target.name === 'rpos') { S.pos = e.target.value; render(); }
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
  window.STIPageInits['results.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
