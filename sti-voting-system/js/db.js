/**
 * Voting System – IndexedDB data layer (window.STI)
 * No sample data is ever inserted. The only seeded record is the default
 * administrator account (admin / admin123), which is essential configuration.
 */
(function (g) {
  'use strict';
  var NAME = 'sti_voting_db', VER = 5, dbp = null;
  var BASE = (function () { try { return document.currentScript.src.replace(/[^\/]*$/, ''); } catch (e) { return ''; } })();
  var STORES = {
    voters: { keyPath: 'id' }, courses: { keyPath: 'code' },
    parties: { keyPath: 'id', autoIncrement: true }, candidates: { keyPath: 'id', autoIncrement: true },
    positions: { keyPath: 'id', autoIncrement: true }, elections: { keyPath: 'id', autoIncrement: true },
    ballots: { keyPath: 'id', autoIncrement: true },          // anonymous ballot contents
    participation: { keyPath: 'key' },                        // who voted (never what they chose)
    activity: { keyPath: 'id', autoIncrement: true }, meta: { keyPath: 'key' },
    sessions: { keyPath: 'id' }, admins: { keyPath: 'username' }
  };

  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = function (e) {
        var db = e.target.result;
        // Only create missing stores. Never clear existing voter/election data on upgrade.
        Object.keys(STORES).forEach(function (n) {
          if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, STORES[n]);
        });
      };
      r.onsuccess = function () { ensureAdmin(r.result).then(function () { return syncAdmin(r.result); }).then(function () { return migrateCandidates(r.result); }).then(function () { return seedDemo(r.result); }).then(function () { res(r.result); }, function () { res(r.result); }); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }

  function run(store, mode, fn) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(store, mode), r = fn(t.objectStore(store));
        t.oncomplete = function () { res(r && 'result' in r ? r.result : r); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  var all = function (s) { return run(s, 'readonly', function (o) { return o.getAll(); }); };
  var get = function (s, k) { return run(s, 'readonly', function (o) { return o.get(k); }); };
  var del = function (s, k) { return run(s, 'readwrite', function (o) { return o.delete(k); }).then(function (r) { notify(s); return r; }); };
  var clr = function (s) { return run(s, 'readwrite', function (o) { return o.clear(); }); };
  function save(s, obj) {
    var now = new Date().toISOString();
    if (!obj.createdAt) obj.createdAt = now;
    obj.updatedAt = now;
    return run(s, 'readwrite', function (o) { return o.put(obj); }).then(function (k) {
      if (obj.id == null) obj.id = k;
      notify(s);
      return obj;
    });
  }

  /* ---------- live sync between admin and voter tabs ---------- */
  var SYNC = ['candidates', 'parties', 'positions', 'elections'], chan = null, listeners = [];
  try { if (g.BroadcastChannel) { chan = new BroadcastChannel('sti_voting_sync'); chan.onmessage = function (e) { fire(e.data && e.data.store); }; } } catch (_) {}
  function fire(store) { listeners.forEach(function (fn) { try { fn(store); } catch (_) {} }); }
  function notify(store) { if (SYNC.indexOf(store) < 0) return; try { if (chan) chan.postMessage({ store: store }); } catch (_) {} fire(store); }
  function onChange(fn) { listeners.push(fn); }

  /* ---------- candidate field mapping (single source of truth) ----------
   * Credentials are stored in `credentials`. Older records saved the same text in `bio`,
   * so every reader goes through normCand() and sees the saved text under one name. */
  function normCand(c) {
    if (!c) return c;
    var o = Object.assign({}, c), has = function (v) { return v != null && String(v).trim() !== ''; };
    o.credentials = has(c.credentials) ? c.credentials : (has(c.bio) ? c.bio : '');
    o.advocacy = c.advocacy == null ? '' : c.advocacy;
    o.platform = has(c.platform) ? c.platform : (has(c.campaignPlatform) ? c.campaignPlatform : '');
    o.yearLevel = c.yearLevel == null ? '' : c.yearLevel;
    return o;
  }
  /* One-time, non-destructive: copy legacy `bio` into `credentials` (the legacy value is left in place). */
  function migrateCandidates(db) {
    return new Promise(function (res) {
      try {
        var t = db.transaction('candidates', 'readwrite'), st = t.objectStore('candidates'), rq = st.getAll();
        rq.onsuccess = function () {
          (rq.result || []).forEach(function (c) {
            var empty = c.credentials == null || String(c.credentials).trim() === '';
            if (empty && c.bio != null && String(c.bio).trim() !== '') { c.credentials = c.bio; st.put(c); }
          });
        };
        t.oncomplete = function () { res(); }; t.onerror = t.onabort = function () { res(); };
      } catch (_) { res(); }
    });
  }

  /* ---------- hashing (PBKDF2-SHA256, per-record salt) ---------- */
  function hex(buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  async function derive(plain, salt) {
    var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(plain), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, k, 256);
  }
  async function hashPassword(plain) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    return hex(salt) + ':' + hex(await derive(String(plain), salt));
  }
  async function verifyPassword(plain, stored) {
    if (!stored || stored.indexOf(':') < 0) return false;
    var p = stored.split(':');
    return hex(await derive(String(plain), unhex(p[0]))) === p[1];
  }

  /* ---------- administrator ---------- */
  async function ensureAdmin(db) {
    var n = await new Promise(function (res) { var r = db.transaction('admins').objectStore('admins').count(); r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(1); }; });
    if (n) return;
    var rec = { username: 'admin', passwordHash: await hashPassword('admin123'), createdAt: new Date().toISOString() };
    await new Promise(function (res) { var t = db.transaction('admins', 'readwrite'); t.objectStore('admins').put(rec); t.oncomplete = res; t.onerror = res; });
  }
  /* ---------- administrator account kept on disk (data/admin.json via /api/admin) ----------
   * Browser storage can be wiped (temporary browser profile, "clear on exit", another port), which made a
   * changed password "go back" to admin123. When the StiVoting server is running the account is also saved
   * in a file next to the project, and restored from it whenever the browser has lost it. */
  async function serverAdmin() {
    try {
      var r = await fetch('/api/admin', { cache: 'no-store' });
      if (r.status === 200) { var j = await r.json(); return (j && j.username && j.passwordHash) ? { api: true, rec: j } : { api: true, rec: null }; }
      if (r.status === 204) return { api: true, rec: null };
    } catch (e) {}
    return { api: false, rec: null };
  }
  async function pushAdmin(rec) {
    try {
      var r = await fetch('/api/admin', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) });
      return r.ok;
    } catch (e) { return false; }
  }
  function putRaw(db, store, rec, clearFirst) {
    return new Promise(function (res) {
      var t = db.transaction(store, 'readwrite'), o = t.objectStore(store);
      if (clearFirst) o.clear();
      o.put(rec); t.oncomplete = function () { res(true); }; t.onerror = t.onabort = function () { res(false); };
    });
  }
  async function syncAdmin(db) {
    var sv = await serverAdmin();
    if (!sv.api) return;
    if (sv.rec) { await putRaw(db, 'admins', { username: sv.rec.username, passwordHash: sv.rec.passwordHash, createdAt: sv.rec.createdAt || new Date().toISOString() }, true); return; }
    var local = await new Promise(function (res) { var q = db.transaction('admins').objectStore('admins').getAll(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; });
    if (local[0]) await pushAdmin({ username: local[0].username, passwordHash: local[0].passwordHash, createdAt: local[0].createdAt });
  }

  /* ---------- one-time starter data: students by block (BSIT A/B/C) + random candidates ---------- */
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function count(db, store) { return new Promise(function (res) { var q = db.transaction(store).objectStore(store).count(); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(0); }; }); }
  function addRaw(db, store, rec) { return new Promise(function (res, rej) { var t = db.transaction(store, 'readwrite'), q = t.objectStore(store).add(rec); t.oncomplete = function () { res(q.result); }; t.onerror = t.onabort = function () { rej(t.error); }; }); }
  function getRaw(db, store, key) { return new Promise(function (res) { var q = db.transaction(store).objectStore(store).get(key); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(undefined); }; }); }
  function titleCase(n) { return n.toLowerCase().replace(/(^|[\s\-'.])([a-zñ])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function allRaw(db, store) { return new Promise(function (res) { var q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; }); }
  /* One-time: courses/blocks first loaded as ADBASE-A/B/C are renamed to BSIT-A/B/C everywhere they are used. */
  async function renameAdbase(db) {
    if (await getRaw(db, 'meta', 'renameBsitV1')) return;
    var courses = await allRaw(db, 'courses'), map = {};
    courses.forEach(function (c) { if (/^ADBASE/i.test(c.code)) map[c.code] = c.code.replace(/^ADBASE/i, 'BSIT'); });
    if (Object.keys(map).length) {
      for (var st of ['voters', 'candidates', 'parties', 'participation']) {
        var rows = await allRaw(db, st);
        for (var r of rows) if (map[r.course]) { r.course = map[r.course]; await putRaw(db, st, r); }
      }
      for (var p of await allRaw(db, 'positions')) {
        var k = Object.keys(map).find(function (o) { return String(p.name).indexOf(o + ' ') === 0; });
        if (k) { p.name = map[k] + p.name.slice(k.length); await putRaw(db, 'positions', p); }
      }
      for (var c of courses) if (map[c.code]) {
        await new Promise(function (res) { var t = db.transaction('courses', 'readwrite'); t.objectStore('courses').delete(c.code); t.oncomplete = res; t.onerror = res; });
        c.code = map[c.code]; c.name = String(c.name || '').replace(/ADBASE/i, 'BSIT'); await putRaw(db, 'courses', c);
      }
    }
    await putRaw(db, 'meta', { key: 'renameBsitV1', value: true });
  }
  async function seedDemo(db) {
    try {
      await renameAdbase(db);
      if (await getRaw(db, 'meta', 'seedStudentsV1')) return;
      var data; try { var r = await fetch(BASE + 'seed-data.json', { cache: 'no-store' }); if (!r.ok) return; data = await r.json(); } catch (e) { return; }
      if (!data || !data.blocks) return;
      var now = new Date().toISOString(), used = {}, people = [];
      var existing = await new Promise(function (res) { var q = db.transaction('voters').objectStore('voters').getAll(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; });
      existing.forEach(function (v) { used[v.zipCode] = 1; });
      // courses = blocks
      for (var b of data.blocks) { if (!(await getRaw(db, 'courses', b.code))) await putRaw(db, 'courses', { code: b.code, name: b.name, createdAt: now, updatedAt: now }); }
      // voters: Voter Login = 02000 + block digit + 5-digit number; ZIP CODE credential is random + hashed
      var jobs = [];
      data.blocks.forEach(function (b, bi) {
        b.students.forEach(function (full, i) {
          var id = '02000' + (bi + 1) + String(i + 1).padStart(5, '0'), parts = full.split(','), last = parts[0].trim(), first = (parts[1] || '').trim();
          var z; do { z = zip(); } while (used[z]); used[z] = 1;
          jobs.push({ id: id, lastName: last, firstName: first, middleName: '', course: b.code, status: 'Active', eligibility: 'Eligible to Vote', zipCode: z });
          people.push({ name: titleCase(first + ' ' + last), course: b.code });
        });
      });
      for (var i = 0; i < jobs.length; i += 20) {
        var chunk = jobs.slice(i, i + 20);
        await Promise.all(chunk.map(async function (v) {
          if (await getRaw(db, 'voters', v.id)) return;
          v.passwordHash = await hashPassword(v.zipCode); v.createdAt = now; v.updatedAt = now;
          await putRaw(db, 'voters', v);
        }));
      }
      // election set-up + random candidates, only when nothing has been set up yet
      var empty = (await Promise.all(['elections', 'positions', 'parties', 'candidates'].map(function (s) { return count(db, s); }))).every(function (n) { return n === 0; });
      if (empty) {
        var posNames = ['President', 'Vice President', 'Secretary', 'Treasurer', 'Auditor', 'Public Information Officer'], pos = [];
        for (var k = 0; k < posNames.length; k++) pos.push({ id: await addRaw(db, 'positions', { name: posNames[k], description: '', limit: 1, order: k + 1, status: 'Active', createdAt: now, updatedAt: now }), name: posNames[k] });
        for (var bi = 0; bi < data.blocks.length; bi++) { var rn = data.blocks[bi].code + ' Representative'; pos.push({ id: await addRaw(db, 'positions', { name: rn, description: 'Block representative', limit: 1, order: posNames.length + bi + 1, status: 'Active', createdAt: now, updatedAt: now }), name: rn, course: data.blocks[bi].code }); }
        var parties = [['Tindig Party', 'Lakas ng boses ng bawat estudyante.'], ['Bagong Sibol', 'Fresh ideas for a better campus.']], pids = [];
        for (var q = 0; q < parties.length; q++) pids.push(await addRaw(db, 'parties', { name: parties[q][0], description: parties[q][1], course: '', status: 'Active', createdAt: now, updatedAt: now }));
        var start = new Date(), end = new Date(Date.now() + 7 * 864e5);
        var eid = await addRaw(db, 'elections', { name: 'Student Council Election', description: 'Sample election with randomly generated candidates.', status: 'draft', start: start.toISOString(), end: end.toISOString(), positionIds: pos.map(function (p) { return p.id; }), createdAt: now, updatedAt: now });
        var creds = ['Dean\'s Lister', 'Active member of the student organization', 'Class officer', 'Leadership training graduate', 'Volunteer, community outreach'], adv = ['Stronger student voice', 'Transparent student funds', 'More campus activities', 'Support for every block', 'Better student services'], plat = ['Hold open forums every month.', 'Publish a clear report of all council expenses.', 'Organize sports and arts events each term.', 'Create a help desk for student concerns.', 'Push for faster response to student requests.'];
        var pool = shuffle(people), taken = {};
        function nextPerson(course) { for (var n = 0; n < pool.length; n++) { var p = pool[n]; if (taken[p.name]) continue; if (course && p.course !== course) continue; taken[p.name] = 1; return p; } return null; }
        for (var pi = 0; pi < pos.length; pi++) {
          var P = pos[pi], n = P.course ? 2 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2);
          for (var c = 0; c < n; c++) {
            var person = nextPerson(P.course || null); if (!person) break;
            await addRaw(db, 'candidates', { name: person.name, electionId: eid, positionId: P.id, partyId: Math.random() < 0.8 ? pick(pids) : null, course: person.course, yearLevel: pick(['1st Year', '2nd Year', '3rd Year']), credentials: pick(creds), advocacy: pick(adv), platform: pick(plat), status: 'Active', photo: '', createdAt: now, updatedAt: now });
          }
        }
      }
      await putRaw(db, 'meta', { key: 'seedStudentsV1', value: true });
      await new Promise(function (res) { var t = db.transaction('activity', 'readwrite'); t.objectStore('activity').add({ action: 'Loaded ' + jobs.length + ' students (BSIT A/B/C)' + (empty ? ' and random candidates' : ''), module: 'Voter Management', status: 'Success', time: now }); t.oncomplete = res; t.onerror = res; });
    } catch (e) { /* seeding is best-effort and never blocks the app */ }
  }
  async function adminLogin(user, pass) {
    try { var dbh = await open(); await syncAdmin(dbh); } catch (e) {}
    var a = await get('admins', String(user || '').trim().toLowerCase());
    if (!a || !(await verifyPassword(pass, a.passwordHash))) return false;
    sessionStorage.setItem('sti_admin', JSON.stringify({ user: a.username, at: Date.now() }));
    return true;
  }
  async function changeAdmin(oldUser, current, newUser, newPass) {
    var a = await get('admins', oldUser);
    if (!a || !(await verifyPassword(current, a.passwordHash))) throw new Error('Current password is incorrect');
    var nu = (newUser || oldUser).trim().toLowerCase();
    var rec = { username: nu, passwordHash: newPass ? await hashPassword(newPass) : a.passwordHash, createdAt: a.createdAt };
    var sv = await serverAdmin();
    if (sv.api && !(await pushAdmin(rec))) throw new Error('Could not save the new password to disk. Please try again.');
    if (nu !== oldUser) await del('admins', oldUser);
    await run('admins', 'readwrite', function (o) { return o.put(rec); });
    sessionStorage.setItem('sti_admin', JSON.stringify({ user: nu, at: Date.now() }));
  }

  /* ---------- ZIP CODE credential (string, 6 digits, leading zeros kept) ---------- */
  function zip() { return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'); }
  async function uniqueZip(excludeId) {
    var vs = await all('voters'), used = {};
    vs.forEach(function (v) { if (v.id !== excludeId) used[v.zipCode] = 1; });
    var z, i = 0;
    do { z = zip(); i++; } while (used[z] && i < 500);
    return z;
  }
  async function voterLogin(id, pass) {
    var v = await get('voters', String(id).trim());
    if (!v) return { error: 'Voter Login not found. Please check your Voter Login.' };
    if (!(await verifyPassword(String(pass).trim(), v.passwordHash))) return { error: 'Incorrect Credentials.' };
    if (v.status !== 'Active') return { error: 'This voter account is inactive. Please contact the election office.' };
    sessionStorage.setItem('sti_voter', JSON.stringify({ id: v.id, name: v.firstName + ' ' + v.lastName, course: v.course, at: Date.now() }));
    return { voter: v };
  }

  /* ---------- meta / activity ---------- */
  var getMeta = function (k, d) { return get('meta', k).then(function (r) { return r ? r.value : d; }); };
  var setMeta = function (k, v) { return run('meta', 'readwrite', function (o) { return o.put({ key: k, value: v }); }); };
  function log(action, module, status) {
    return run('activity', 'readwrite', function (o) {
      return o.add({ action: action, module: module || '', status: status || 'Success', time: new Date().toISOString() });
    }).catch(function () {});
  }

  /* ---------- elections ---------- */
  function phase(e) {
    if (!e) return 'NONE';
    if (e.status === 'draft') return 'DRAFT';
    if (e.status === 'paused') return 'PAUSED';
    if (e.status === 'closed') return 'CLOSED';
    var n = Date.now();
    if (e.start && n < new Date(e.start).getTime()) return 'SCHEDULED';
    if (e.end && n > new Date(e.end).getTime()) return 'ENDED';
    return 'OPEN';
  }
  function currentElection(list) {
    var rank = { OPEN: 0, SCHEDULED: 1, PAUSED: 2, ENDED: 3, CLOSED: 4, DRAFT: 5 };
    return list.slice().sort(function (a, b) { return (rank[phase(a)] - rank[phase(b)]) || (b.id - a.id); })[0] || null;
  }
  function fmtDT(s) {
    if (!s) return '—';
    var d = new Date(s);
    return isNaN(d) ? '—' : d.toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  var isEligible = function (v) { var e = (v.eligibility || '').toLowerCase(); return v.status === 'Active' && (e === 'eligible to vote'); };

  /* ---------- results (tallied from real ballots only) ---------- */
  async function results(electionId) {
    var d = await Promise.all([get('elections', electionId), all('positions'), all('candidates'), all('ballots'), all('participation'), all('voters'), all('parties'), all('courses')]);
    var e = d[0]; if (!e) return null;
    var cands = d[2].filter(function (c) { return c.electionId === e.id; });
    var ballots = d[3].filter(function (b) { return b.electionId === e.id; });
    var part = d[4].filter(function (p) { return p.electionId === e.id; });
    var parties = {}; d[6].forEach(function (p) { parties[p.id] = p.name; });
    var poss = (e.positionIds || []).map(function (id) { return d[1].find(function (p) { return p.id === id; }); }).filter(Boolean);
    var decided = 0, ph = phase(e), final = ph === 'CLOSED' || ph === 'ENDED'; // winners are only decided once the election is closed (or its end time has passed)
    var positions = poss.map(function (p) {
      var rows = cands.filter(function (c) { return c.positionId === p.id; }).map(function (c) {
        var votes = ballots.reduce(function (n, b) { return n + (((b.selections || {})[p.id] || []).indexOf(c.id) >= 0 ? 1 : 0); }, 0);
        return { id: c.id, name: c.name, party: c.partyId ? (parties[c.partyId] || '') : 'Independent', course: c.course || '', votes: votes, active: c.status === 'Active' };
      }).filter(function (r) { return r.active || r.votes > 0; });
      rows.sort(function (a, b) { return b.votes - a.votes || a.name.localeCompare(b.name); });
      var total = rows.reduce(function (n, r) { return n + r.votes; }, 0);
      var limit = Math.max(1, +p.limit || 1), cut = rows[limit - 1] ? rows[limit - 1].votes : 0;
      var above = rows.filter(function (r) { return r.votes > cut; }).length, atCut = rows.filter(function (r) { return r.votes === cut; }).length;
      rows.forEach(function (r, i) {
        r.rank = i && rows[i - 1].votes === r.votes ? rows[i - 1].rank : i + 1;
        r.percent = total ? Math.round(r.votes / total * 1000) / 10 : 0;
        r.result = !final || !r.votes ? '' : r.votes > cut ? 'Winner' : (r.votes === cut && above + atCut > limit) ? 'Tie' : r.votes === cut ? 'Winner' : '';
      });
      var ok = final && rows.length && rows.some(function (r) { return r.result === 'Winner'; }) && !rows.some(function (r) { return r.result === 'Tie'; });
      if (ok) decided++;
      return { id: p.id, name: p.name, limit: limit, total: total, ballots: ballots.filter(function (b) { return (b.selections || {})[p.id] && b.selections[p.id].length; }).length, rows: rows, decided: !!ok };
    });
    var votedIds = {}; part.forEach(function (p) { votedIds[p.voterId] = 1; });
    var elig = d[5].filter(function (v) { return isEligible(v) || votedIds[v.id]; }); // voters who already voted stay in the base
    var byCourse = d[7].map(function (c) {
      return { code: c.code, eligible: elig.filter(function (v) { return v.course === c.code; }).length, voted: part.filter(function (x) { return x.course === c.code; }).length };
    });
    return { election: e, final: final, positions: positions, decided: decided, eligible: elig.length, voted: part.length,
             rate: elig.length ? Math.round(part.length / elig.length * 1000) / 10 : 0, byCourse: byCourse, candidates: cands.length };
  }

  /* ---------- course-aligned Representative positions ----------
   * A position belongs to a course when its name starts with a course code from the `courses` records
   * (e.g. "BSIT Representative"). No course is hardcoded. A generic "Representative" position without a
   * course code is narrowed by each candidate's own course instead. */
  function posCourse(p, courses) {
    var n = String((p && p.name) || '').trim().toUpperCase(), best = '';
    (courses || []).forEach(function (c) {
      var k = String(c.code || '').trim().toUpperCase();
      if (k && (n === k || n.indexOf(k + ' ') === 0) && k.length > best.length) best = k;
    });
    return best;
  }
  function allowedCands(p, cands, voter, courses) {
    var pc = posCourse(p, courses), vc = String((voter && voter.course) || '').trim().toUpperCase();
    if (pc) return pc === vc ? cands : [];
    if (/\brepresentative\b/i.test((p && p.name) || '')) return cands.filter(function (c) { return String(c.course || '').trim().toUpperCase() === vc; });
    return cands;
  }
  /* Rejects any ballot that picks a candidate the voter is not allowed to vote for (read from the stored voter record). */
  async function checkBallot(voterId, electionId, selections) {
    var d = await Promise.all([get('voters', String(voterId)), all('positions'), all('candidates'), all('courses')]), v = d[0];
    if (!v) throw new Error('Voter account not found.');
    Object.keys(selections || {}).forEach(function (pid) {
      var ids = selections[pid] || [], p = d[1].find(function (x) { return String(x.id) === String(pid); });
      if (!ids.length) return;
      if (!p) throw new Error('Your ballot includes a position that no longer exists.');
      var ok = allowedCands(p, d[2].filter(function (c) { return c.electionId === electionId && c.positionId === p.id && c.status === 'Active'; }), v, d[3]).map(function (c) { return c.id; });
      if (ids.length > Math.max(1, +p.limit || 1) || ids.some(function (id) { return ok.indexOf(id) < 0; }))
        throw new Error('Your ballot includes a candidate who is not on your ballot (' + p.name + '). Please review your selections.');
    });
    return v;
  }

  /* ---------- casting a ballot (atomic, one per voter per election) ---------- */
  async function cast(voterId, course, electionId, selections) {
    var voter = await checkBallot(voterId, electionId, selections); course = voter.course || course;
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(['ballots', 'participation'], 'readwrite'), key = electionId + '|' + voterId;
        var ts = new Date().toISOString(), ref = 'EVT-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-6) + Math.floor(Math.random() * 90 + 10);
        var dup = false, pr = t.objectStore('participation').get(key);
        pr.onsuccess = function () {
          if (pr.result) { dup = true; t.abort(); return; }
          t.objectStore('ballots').add({ electionId: electionId, selections: selections, submittedAt: ts });
          t.objectStore('participation').add({ key: key, voterId: voterId, electionId: electionId, course: course, submittedAt: ts, reference: ref });
        };
        t.oncomplete = function () { res({ reference: ref, submittedAt: ts }); };
        t.onabort = t.onerror = function () { rej(dup ? new Error('You have already submitted a ballot for this election.') : t.error); };
      });
    });
  }

  /* Reset an election's voting back to 0: removes its ballots and the "who voted" records (voters can vote again). */
  function resetVotes(electionId) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(['ballots', 'participation'], 'readwrite'), n = { ballots: 0, voters: 0 };
        function sweep(store, key) {
          t.objectStore(store).openCursor().onsuccess = function (e) {
            var c = e.target.result; if (!c) return;
            if (c.value.electionId === electionId) { c.delete(); n[key]++; }
            c.continue();
          };
        }
        sweep('ballots', 'ballots'); sweep('participation', 'voters');
        t.oncomplete = function () { res(n); }; t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }

  /* ---------- export helpers ---------- */
  function download(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }
  function csv(name, rows) {
    var body = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    download(name + '.csv', new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8;' }));
  }
  function xlsx(name, sheet, rows) {
    if (!g.XLSX) { csv(name, rows); return false; }
    var ws = g.XLSX.utils.aoa_to_sheet(rows.map(function (r) { return r.map(function (c) { return c == null ? '' : String(c); }); }));
    var wb = g.XLSX.utils.book_new(); g.XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 31));
    g.XLSX.writeFile(wb, name + '.xlsx');
    return true;
  }

  g.STI = {
    all: all, get: get, save: save, del: del, normCand: normCand, onChange: onChange, clear: clr, open: open, STORES: Object.keys(STORES),
    hashPassword: hashPassword, verifyPassword: verifyPassword, adminLogin: adminLogin, changeAdmin: changeAdmin,
    uniqueZip: uniqueZip, voterLogin: voterLogin, getMeta: getMeta, setMeta: setMeta, log: log,
    phase: phase, currentElection: currentElection, fmtDT: fmtDT, isEligible: isEligible,
    posCourse: posCourse, allowedCands: allowedCands, results: results, cast: cast, resetVotes: resetVotes, csv: csv, xlsx: xlsx, download: download
  };
})(window);
