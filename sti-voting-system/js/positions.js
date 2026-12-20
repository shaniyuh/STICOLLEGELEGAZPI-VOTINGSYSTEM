/** Positions – CRUD against IndexedDB */
(function () {
  'use strict';
  var C = UI.C, esc = UI.esc, S = { pos: [], cands: [], elecs: [] };
  async function load() {
    var d = await Promise.all([STI.all('positions'), STI.all('candidates'), STI.all('elections')]);
    S.pos = d[0].sort(function (a, b) { return (a.order || 0) - (b.order || 0) || a.id - b.id; }); S.cands = d[1]; S.elecs = d[2]; render();
  }
  function render() {
    var h = UI.header({ eyebrow: 'Election Setup', title: 'Positions', sub: 'Set the offices students can run for and vote on.',
      actions: '<button type="button" data-act="p-add" class="' + C.btn + '">' + UI.icon('plus', 'mr-1') + 'Add Position</button>' });
    if (!S.pos.length) return UI.main(h + '<div class="mt-6">' + UI.empty('briefcase', 'No positions yet', 'Add the offices students can run for, such as President or Secretary.', '<button type="button" data-act="p-add" class="mt-4 ' + C.btn + '">Add Position</button>') + '</div>');
    h += '<section class="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div class="overflow-x-auto"><table class="w-full min-w-[820px] text-left text-sm"><thead class="bg-muted text-xs text-muted-foreground"><tr>' +
      ['Position', 'Description', 'Limit', 'Order', 'Candidates', 'Actions'].map(function (x) { return '<th class="' + C.th + '">' + x + '</th>'; }).join('') + '</tr></thead><tbody class="divide-y divide-border">' +
      S.pos.map(function (p) {
        var n = S.cands.filter(function (c) { return c.positionId === p.id; }).length;
        return '<tr><td class="' + C.td + ' font-semibold text-foreground">' + esc(p.name) + '</td><td class="' + C.td + ' text-muted-foreground">' + esc(p.description || '—') + '</td><td class="' + C.td + '">' + p.limit + '</td><td class="' + C.td + '">' + String(p.order || 0).padStart(2, '0') + '</td><td class="' + C.td + '">' + n + '</td><td class="px-5 py-3 whitespace-nowrap">' +
          '<button type="button" data-act="p-edit" data-id="' + p.id + '" class="mr-3 text-sm font-semibold text-primary hover:underline">Edit</button><button type="button" data-act="p-del" data-id="' + p.id + '" class="text-sm font-semibold text-destructive hover:underline">Delete</button></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    UI.main(h);
  }
  function openForm(p) {
    var e = !!p; p = p || { limit: 1, order: S.pos.length + 1, status: 'Active' };
    UI.modal({ title: e ? 'Edit position' : 'Add Position', size: 'max-w-xl',
      body: '<form id="pf" class="grid gap-4 md:grid-cols-2" onsubmit="return false">' + UI.field('Position name', UI.input('name', p.name || '', 'placeholder="e.g. President"'), { req: 1, span: 1 }) +
        UI.field('Votes allowed per voter', UI.input('limit', p.limit, 'type="number" min="1" max="20"'), { req: 1, hint: 'Maximum candidates a voter may choose (also the number of winners).' }) +
        UI.field('Description', UI.area('description', p.description || '', 2), { span: 1, opt: 1 }) + UI.field('Display order', UI.input('order', p.order, 'type="number" min="1"'), {}) + '</form>',
      actions: [{ label: 'Cancel' }, { label: e ? 'Save changes' : 'Save position', cls: C.btn, onClick: async function (el, api) {
        var f = UI.vals(el.querySelector('#pf'));
        if (!f.name) return UI.toast('Position name is required.', 'error');
        if (S.pos.some(function (x) { return x.id !== p.id && x.name.toLowerCase() === f.name.toLowerCase(); })) return UI.toast('A position with that name already exists.', 'error');
        var lim = parseInt(f.limit, 10); if (!(lim >= 1)) return UI.toast('Limit must be at least 1.', 'error');
        await STI.save('positions', Object.assign({}, p, { name: f.name, description: f.description, limit: lim, order: parseInt(f.order, 10) || 0, status: p.status || 'Active' }));
        STI.log((e ? 'Updated position ' : 'Added position ') + f.name, 'Positions'); api.close(); await load(); UI.toast('Position saved.', 'success');
      } }] });
  }
  UI.actions({
    'p-add': function () { openForm(); },
    'p-edit': function (t) { openForm(S.pos.find(function (p) { return p.id == t.dataset.id; })); },
    'p-del': async function (t) {
      var p = S.pos.find(function (x) { return x.id == t.dataset.id; });
      var used = S.cands.some(function (c) { return c.positionId === p.id; }) || S.elecs.some(function (e) { return (e.positionIds || []).indexOf(p.id) >= 0; });
      if (used) {
        if (!await UI.confirm({ title: 'Delete position?', message: 'Delete <b>' + esc(p.name) + '</b>? It is used by candidates or elections, so its record is kept (marked Inactive) to preserve election history.', ok: 'Delete', danger: 1 })) return;
        p.status = 'Inactive'; await STI.save('positions', p); STI.log('Deactivated position ' + p.name, 'Positions');
      } else {
        if (!await UI.confirm({ title: 'Delete position?', message: 'Delete <b>' + esc(p.name) + '</b>?', ok: 'Delete', danger: 1 })) return;
        await STI.del('positions', p.id); STI.log('Deleted position ' + p.name, 'Positions');
      }
      load(); UI.toast('Done.', 'success');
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
  window.STIPageInits['position.html'] = boot;
  // Only auto-boot on real full page load — not when script is injected for soft nav
  if (!window.__STI_SOFT_NAV) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { boot(); });
    } else {
      boot();
    }
  }
})();
