/** Admin dashboard – statistics computed from real records */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc;
  async function load() {
    var els = await STI.all('elections'), cur = STI.currentElection(els), cands = await STI.all('candidates'), voters = await STI.all('voters');
    var r = cur ? await STI.results(cur.id) : null, elig = voters.filter(STI.isEligible).length;
    var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    var h = UI.header({ eyebrow: cur ? cur.name : 'School Election', title: greet + ', Admin!' });
    var G = '#2563EB';
    var stat = function (ic, n, l, link, lt) {
      var t = link ? 'a href="' + link + '"' : 'div';
      return '<' + t + ' class="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm block">' +
        '<div class="absolute inset-x-0 top-0 h-1.5 rounded-t-xl" style="background:' + G + '"></div>' +
        '<div class="grid h-10 w-10 place-items-center rounded-xl" style="background:rgba(37,99,235,.14);color:' + G + '">' + UI.icon(ic, 'text-xl') + '</div>' +
        '<p class="mt-4 text-sm text-muted-foreground">' + l + '</p>' +
        '<p class="mt-1 text-2xl font-heading font-bold text-foreground">' + n + '</p>' +
        (lt ? '<span class="mt-3 inline-block text-sm font-semibold text-primary">' + lt + ' →</span>' : '') +
        '</' + (link ? 'a' : 'div') + '>';
    };
    h += '<section class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">' + stat('users', elig, 'Eligible Voters', 'voter_management.html', 'Manage Voters') + stat('circle-check', r ? r.voted : 0, 'Voted', 'results.html', 'View Participation') +
      stat('activity', (r ? r.rate : 0) + '%', 'Participation Rate') + stat('user-check', cands.length, 'Candidates', 'candidates.html', 'Manage Candidates') + '</section>';
    if (!cur) h += '<section class="mt-6">' + UI.empty('vote', 'No election created yet', 'Create an election to start collecting votes.', '<a href="election.html" class="mt-4 ' + C.btn + '">Create Election</a>') + '</section>';
    else {
      var ph = STI.phase(cur), msg = ph === 'OPEN' ? 'Voting closes ' + STI.fmtDT(cur.end) + '.' : ph === 'SCHEDULED' ? 'Voting opens ' + STI.fmtDT(cur.start) + '.' : ph === 'DRAFT' ? 'This election is a draft. Activate it from Elections.' : 'Voting is ' + ph.toLowerCase() + '.';
      h += '<section class="mt-6 grid gap-6 xl:grid-cols-3"><div class="rounded-2xl border border-border bg-card p-6 shadow-sm xl:col-span-2"><div class="flex items-start justify-between gap-3"><div><p class="text-xs font-bold text-primary">' + esc(cur.name) + '</p><h2 class="mt-1 text-lg font-heading font-semibold text-foreground">Election is ' + ph.toLowerCase() + '</h2><p class="mt-1 text-sm text-muted-foreground">' + msg + '</p></div>' + UI.badge(ph, ph === 'OPEN' ? 'green' : 'gray') + '</div>' +
        '<div class="mt-6"><div class="mb-2 flex justify-between text-sm"><span class="font-medium text-foreground">Voter participation</span><span class="font-semibold text-primary">' + r.rate + '%</span></div><div class="h-3 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary" style="width:' + r.rate + '%"></div></div><p class="mt-2 text-xs text-muted-foreground">' + r.voted + ' of ' + r.eligible + ' eligible voters have submitted a ballot.</p></div>' +
        '<div class="mt-6 flex flex-wrap gap-3"><a href="voter_management.html" class="' + C.btn + '">Add Voter</a><a href="candidates.html" class="' + C.btn2 + '">Manage Candidates</a></div></div>' +
        '<div class="rounded-2xl border border-border bg-card p-6 shadow-sm"><h2 class="text-lg font-heading font-semibold text-foreground">Participation by course</h2><div class="mt-4 space-y-4">' +
        (r.byCourse.length ? r.byCourse.map(function (c) { var p = c.eligible ? Math.round(c.voted / c.eligible * 100) : 0; return '<div><div class="flex justify-between text-sm"><span class="font-medium text-foreground">' + esc(c.code) + '</span><span class="text-muted-foreground">' + c.voted + ' / ' + c.eligible + '</span></div><div class="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary" style="width:' + p + '%"></div></div></div>'; }).join('') : '<p class="text-sm text-muted-foreground">No courses yet. Add them in Voter Management.</p>') +
        '</div><p class="mt-4 text-xs text-muted-foreground">Participation tracking shows who voted, never ballot choices.</p></div></section>';
    }
    UI.main(h);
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
  window.STIPageInits['admin_dashboard.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
