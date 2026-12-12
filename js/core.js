/* Find My Maintenance: data, storage, schedule math and free data sources. No UI here. */
(function () {
  'use strict';
  const DAY = 86400000;
  const MONTH_DAYS = 30.44;
  const KEY = 'fmm.v1';
  const SOON_MILES = 500, SOON_DAYS = 30;

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const todayISO = () => isoDate(new Date());
  function isoDate(d) { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function parseDate(s) { if (!s) return null; if (s instanceof Date) return s; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date(s); }
  function addMonths(d, n) { const x = new Date(parseDate(d)); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; }
  const daysBetween = (a, b) => (parseDate(b) - parseDate(a)) / DAY;

  /* ---------- storage ---------- */
  function defaults() {
    return {
      v: 1, lang: null, theme: 'system', scheme: 'graphite', installSeen: false, cars: [], log: [], currentCarId: null,
      reminders: { weeks2: true, miles500: true, notify: false, weekly: false },
      lastNotified: null, lastBackup: null, lastStaleNag: null
    };
  }
  /* Demo mode (?demo=1): nothing is saved, so many previews can run side by side. */
  const Q = new URLSearchParams(location.search);
  const DEMO = Q.get('demo') === '1' || window.FMM_DEMO === 'flow';
  function load() {
    // 'flow' demo: starts like a first visit (language, look, install), with nothing saved
    if (DEMO && Q.get('demo') !== '1') return Object.assign(defaults(), { demo: true });
    if (DEMO) return Object.assign(defaults(), { lang: Q.get('lang') || 'en', themeChosen: true, installSeen: true, theme: Q.get('theme') || 'system', scheme: Q.get('scheme') || 'graphite', demo: true });
    try { const raw = localStorage.getItem(KEY); if (!raw) return defaults(); return Object.assign(defaults(), JSON.parse(raw)); }
    catch (e) { return defaults(); }
  }
  let saveError = null;
  function save(state) {
    if (DEMO) return true;
    try { localStorage.setItem(KEY, JSON.stringify(state)); saveError = null; return true; }
    catch (e) { saveError = e; return false; }
  }

  /* ---------- schedule table ---------- */
  let TABLE = null;
  async function loadTable() {
    if (TABLE) return TABLE;
    const r = await fetch('data/schedules.json', { cache: 'no-cache' });
    TABLE = await r.json();
    return TABLE;
  }
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const modelOk = (car, names) => {
    const model = norm(car.baseModel || car.model);
    return [].concat(names).some(n => model === norm(n) || model.startsWith(norm(n) + ' '));
  };
  /* Most specific entry wins: the longest matching model name ("Corolla Cross" over "Corolla"), then a single-model entry over a group. */
  function findResearched(table, car) {
    const model = norm(car.baseModel || car.model);
    const score = e => Math.max(...[].concat(e.match.models || e.match.model).map(n => (model === norm(n) || model.startsWith(norm(n) + ' ')) ? norm(n).length : -1)) * 10 + (e.match.models ? 0 : 1);
    const hits = (table.researched || []).filter(e => {
      const m = e.match;
      if (norm(car.make) !== norm(m.make)) return false;
      if (!modelOk(car, m.models || m.model)) return false;
      if (car.year < m.years[0] || car.year > m.years[1]) return false;
      if (m.fuel && (car.fuel || 'gas') !== m.fuel) return false;
      if (m.engineL && car.engineL && Math.abs(m.engineL - car.engineL) > 0.15) return false;
      if (m.engineL && !car.engineL && m.engineRequired) return false;
      return true;
    });
    return hits.reduce((best, e) => (!best || score(e) > score(best) ? e : best), null) || undefined;
  }
  /* Carmaker-wide schedule, used when the exact car was not researched. */
  function findBrand(table, car) {
    const make = norm(car.make), fuel = car.fuel || 'gas';
    return (table.brands || []).find(b => b.makes.some(m => norm(m) === make) && (!b.fuels || b.fuels.includes(fuel)));
  }

  const IV = ['miles', 'months', 'severeMiles', 'severeMonths', 'firstMiles', 'firstMonths', 'severeOnly'];
  /* An entry either lists its full items, or starts from the typical list and changes it:
     drop = ids to remove, set = {id: new intervals}, add = new items (like = copy the words of a typical item). */
  function resolveItems(table, entry, car, src) {
    const fuel = car.fuel || 'gas';
    if (entry.items) return entry.items.map(it => Object.assign({}, it));
    if (entry.base) { /* start from a shared template in table.templates, then apply this entry's own changes */
      const b = (table.templates || {})[entry.base] || {};
      entry = Object.assign({}, entry, { base: null, drop: [].concat(b.drop || [], entry.drop || []), set: Object.assign({}, b.set, entry.set), add: [].concat(b.add || [], entry.add || []) });
    }
    const lib = (table.typical.items || []);
    let items = lib.filter(it => it.fuels.includes(fuel)).map(it => { const x = Object.assign({}, it, { source: 'typical' }); delete x.fuels; return x; });
    items = items.filter(it => !(entry.drop || []).includes(it.id));
    for (const [id, ov] of Object.entries(entry.set || {})) {
      const it = items.find(i => i.id === id); if (!it) continue;
      if (IV.some(k => k in ov)) IV.forEach(k => delete it[k]);
      Object.assign(it, ov); if (!ov.source) it.source = src;
    }
    for (const a of entry.add || []) {
      if (a.fuels && !a.fuels.includes(fuel)) continue;
      if (a.awd && car.awd === false) continue;
      const base = a.like ? lib.find(i => i.id === a.like) : null;
      const x = Object.assign({}, base || {}, a, { source: a.source || src }); delete x.fuels; delete x.like; delete x.awd;
      items = items.filter(i => i.id !== x.id); items.push(x);
    }
    return items.filter(it => !(entry.drop || []).includes(it.id));
  }
  function finishItems(items, url, date) {
    return items.map(it => Object.assign(it, {
      orig: { miles: it.miles || null, months: it.months || null, severeMiles: it.severeMiles || null, severeMonths: it.severeMonths || null },
      sourceUrl: it.source === 'typical' ? '' : url, sourceDate: date
    }));
  }

  /* Build the car's item list from the table. Keeps nothing from before (used at setup).
     Order: this exact car (researched) > the carmaker's general schedule (brand) > typical. */
  function buildSchedule(table, car) {
    const entry = findResearched(table, car);
    if (entry) {
      car.scheduleKey = entry.key; car.scheduleLabel = entry.label; car.manualUrl = entry.manualUrl; car.ownerSite = entry.ownerSite || '';
      car.sourceTitle = entry.sourceTitle; car.scheduleNotes = entry.notes || ''; car.scheduleKind = 'exact';
      car.items = finishItems(resolveItems(table, entry, car, entry.source || 'website'), entry.manualUrl, entry.checkedOn);
      return { official: true, kind: 'exact', entry };
    }
    const brand = findBrand(table, car);
    if (brand && brand.typicalOnly) { /* no official numbers found for this brand: typical items, plus the brand's notes */
      car.scheduleKey = 'typical'; car.scheduleLabel = ''; car.sourceTitle = ''; car.scheduleKind = 'typical';
      car.manualUrl = ''; car.ownerSite = brand.ownerSite || ''; car.scheduleNotes = brand.notes || '';
      car.items = finishItems(resolveItems(table, brand, car, 'typical'), '', table.version);
      return { official: false, kind: 'typical' };
    }
    if (brand) {
      car.scheduleKey = 'brand:' + brand.key; car.scheduleLabel = brand.label; car.manualUrl = brand.manualUrl || ''; car.ownerSite = brand.ownerSite || '';
      car.sourceTitle = brand.sourceTitle || ''; car.scheduleNotes = brand.notes || ''; car.scheduleKind = 'brand'; car.brandName = brand.name;
      car.items = finishItems(resolveItems(table, brand, car, 'brand'), brand.manualUrl || '', brand.checkedOn || table.version);
      return { official: false, kind: 'brand', entry: brand };
    }
    car.scheduleKey = 'typical'; car.scheduleLabel = ''; car.sourceTitle = ''; car.scheduleKind = 'typical';
    car.manualUrl = ''; car.ownerSite = ''; car.scheduleNotes = '';
    car.items = finishItems(resolveItems(table, {}, car, 'typical'), '', table.version);
    return { official: false, kind: 'typical' };
  }

  /* ---------- mileage ---------- */
  function milesPerMonth(car) {
    const r = (car.readings || []).slice().sort((a, b) => parseDate(a.date) - parseDate(b.date));
    if (r.length >= 2) {
      const first = r[0], last = r[r.length - 1];
      const days = daysBetween(first.date, last.date);
      if (days >= 14 && last.miles > first.miles) return Math.round((last.miles - first.miles) / days * MONTH_DAYS);
    }
    return car.mpmGuess || 1000;
  }
  function lastReading(car) {
    const r = (car.readings || []).slice().sort((a, b) => parseDate(a.date) - parseDate(b.date) || a.miles - b.miles);
    return r[r.length - 1] || { miles: 0, date: car.addedAt };
  }
  /* Returns {miles, estimated, reading, daysSince, mpm} */
  function currentMiles(car, now = new Date()) {
    const r = lastReading(car);
    const daysSince = Math.max(0, daysBetween(r.date, now));
    const mpm = milesPerMonth(car);
    if (daysSince < 7) return { miles: r.miles, estimated: false, reading: r, daysSince, mpm };
    return { miles: Math.round(r.miles + mpm * daysSince / MONTH_DAYS), estimated: true, reading: r, daysSince, mpm };
  }
  function addReading(car, miles, date, source) {
    car.readings = car.readings || [];
    car.readings.push({ miles: Math.round(miles), date: date || todayISO(), source: source || 'manual' });
  }

  /* ---------- urgency ---------- */
  function intervals(car, it) {
    const severe = car.drive === 'severe';
    return {
      miles: (severe && it.severeMiles) || it.miles || null,
      months: (severe && it.severeMonths) || it.months || null,
      usedSevere: severe && !!(it.severeMiles || it.severeMonths)
    };
  }
  function applies(car, it) { return !it.severeOnly || car.drive === 'severe'; }

  /* Work out when an item is next due and how urgent it is. Miles and time, whichever comes first. */
  function plan(car, it, now = new Date(), cm) {
    cm = cm || currentMiles(car, now);
    const cur = cm.miles;
    const iv = intervals(car, it);
    let baseMiles = null, baseDate = null, assumed = false;
    const last = it.lastMiles != null ? { miles: it.lastMiles, date: it.lastDate } : null;
    const skip = it.ignore && it.ignore.mode === 'skip' ? { miles: it.ignore.atMiles, date: it.ignore.atDate } : null;
    let ref = last;
    if (skip && (!last || (skip.miles || 0) >= (last.miles || 0))) ref = skip;

    let nextMiles = null, nextDate = null, spanMiles = iv.miles, spanMonths = iv.months;
    if (ref) {
      baseMiles = ref.miles; baseDate = ref.date;
      if (iv.miles && baseMiles != null) nextMiles = baseMiles + iv.miles;
      if (iv.months && baseDate) nextDate = addMonths(baseDate, iv.months);
    } else {
      assumed = true;
      const carStart = new Date(car.year - 1, 9, 1); // model years usually go on sale the fall before
      if (iv.miles) {
        if (it.firstMiles && cur < it.firstMiles) { nextMiles = it.firstMiles; spanMiles = it.firstMiles; }
        else if (it.firstMiles) { nextMiles = it.firstMiles + Math.max(1, Math.ceil((cur - it.firstMiles) / iv.miles)) * iv.miles; }
        else { nextMiles = Math.max(1, Math.ceil(cur / iv.miles)) * iv.miles; if (nextMiles === cur) nextMiles = cur; }
        baseMiles = nextMiles - spanMiles;
      }
      if (iv.months) {
        const ageMonths = daysBetween(carStart, now) / MONTH_DAYS;
        if (it.firstMonths && ageMonths < it.firstMonths) { nextDate = addMonths(carStart, it.firstMonths); spanMonths = it.firstMonths; baseDate = carStart; }
        else { baseDate = car.addedAt; nextDate = addMonths(car.addedAt, iv.months); }
      }
    }
    const milesLeft = nextMiles != null ? nextMiles - cur : null;
    const daysLeft = nextDate ? daysBetween(now, nextDate) : null;
    const mpd = cm.mpm / MONTH_DAYS;
    const daysByMiles = milesLeft != null && mpd > 0 ? milesLeft / mpd : null;
    const effDays = [daysLeft, daysByMiles].filter(x => x != null).reduce((a, b) => Math.min(a, b), Infinity);

    let status = 'later';
    if ((milesLeft != null && milesLeft <= 0) || (daysLeft != null && daysLeft <= 0)) status = 'overdue';
    else if ((milesLeft != null && milesLeft <= SOON_MILES) || (daysLeft != null && daysLeft <= SOON_DAYS) || effDays <= SOON_DAYS) status = 'soon';

    let frac = 0;
    if (nextMiles != null && spanMiles) frac = Math.max(frac, 1 - milesLeft / spanMiles);
    if (nextDate && spanMonths) frac = Math.max(frac, 1 - daysLeft / (spanMonths * MONTH_DAYS));
    frac = Math.max(0.03, Math.min(1, frac));

    const ign = ignoreState(it, now, cur);
    const snoozed = it.snoozeUntil && parseDate(it.snoozeUntil) > now;
    const expectedDate = isFinite(effDays) ? new Date(now.getTime() + effDays * DAY) : null;
    return { status, nextMiles, nextDate, milesLeft, daysLeft, effDays, frac, cur, estimated: cm.estimated, ignored: ign, snoozed, assumed, baseMiles, baseDate, iv, expectedDate };
  }
  function ignoreState(it, now, cur) {
    const g = it.ignore;
    if (!g) return null;
    if (g.mode === 'never') return g;
    if (g.mode === 'months' && parseDate(g.until) > now) return g;
    return null; // 'skip' is handled by moving the baseline, so the item is active again
  }
  const RANK = { recall: 0, overdue: 1, soon: 2, later: 3 };

  /* All rows for the garage, including recalls, sorted by urgency. */
  function rows(car, now = new Date()) {
    const cm = currentMiles(car, now);
    const out = [];
    (car.recalls && car.recalls.list || []).forEach(rc => {
      if (!rc.fixed) out.push({ kind: 'recall', id: rc.id, recall: rc, status: 'recall', effDays: -1 });
    });
    (car.items || []).filter(it => applies(car, it)).forEach(it => {
      const p = plan(car, it, now, cm);
      out.push({ kind: 'item', id: it.id, item: it, p, status: p.status, effDays: p.effDays });
    });
    out.sort((a, b) => RANK[a.status] - RANK[b.status] || a.effDays - b.effDays);
    return { rows: out, cm };
  }

  /* Alerts: recalls, overdue, plus items close per the reminder settings. Ignored and snoozed items leave alerts. */
  function alerts(state, now = new Date()) {
    const out = [];
    state.cars.forEach(car => {
      rows(car, now).rows.forEach(r => {
        if (r.kind === 'recall') { out.push(Object.assign({ car }, r)); return; }
        if (r.p.ignored || r.p.snoozed) return;
        const p = r.p;
        const near = (state.reminders.weeks2 && ((p.daysLeft != null && p.daysLeft <= 14) || (p.effDays <= 14))) ||
                     (state.reminders.miles500 && p.milesLeft != null && p.milesLeft <= 500);
        if (r.status === 'overdue' || near) out.push(Object.assign({ car }, r));
      });
    });
    out.sort((a, b) => RANK[a.status] - RANK[b.status] || a.effDays - b.effDays);
    return out;
  }

  /* Mark an item done: restart its countdown, log it, update mileage. */
  function markDone(state, car, it, { date, miles, cost, where, notes }) {
    it.lastMiles = miles; it.lastDate = date;
    if (it.ignore && it.ignore.mode === 'skip') delete it.ignore;
    delete it.snoozeUntil;
    state.log.push({ id: uid(), carId: car.id, itemId: it.id, what: it.en, whatEs: it.es, date, miles, cost: cost || null, where: where || '', notes: notes || '' });
    const lr = lastReading(car);
    if (miles > lr.miles || parseDate(date) > parseDate(lr.date)) addReading(car, miles, date, 'service');
  }

  /* Full schedule: every milestone in mileage order. */
  function milestones(car, now = new Date(), log) {
    const cm = currentMiles(car, now);
    const cur = cm.miles;
    const tracked = car.readings && car.readings.length ? Math.min(...car.readings.map(r => r.miles)) : 0;
    const maxM = Math.max(150000, Math.ceil((cur + 60000) / 10000) * 10000);
    const map = new Map();
    const timeOnly = [];
    (car.items || []).filter(it => applies(car, it)).forEach(it => {
      const iv = intervals(car, it);
      if (!iv.miles) { timeOnly.push({ it, p: plan(car, it, now, cm) }); return; }
      const p = plan(car, it, now, cm);
      const put = (m, st) => { if (!map.has(m)) map.set(m, []); if (!map.get(m).some(x => x.it === it)) map.get(m).push({ it, st, ignored: !!p.ignored }); };
      // done: from the service log and the last-done record
      const done = (log || []).filter(l => l.carId === car.id && l.itemId === it.id).map(l => l.miles);
      if (it.lastMiles != null) done.push(it.lastMiles);
      done.forEach(m => put(m, 'done'));
      // before tracking: the maker's milestones from before we knew anything
      const known = Math.min(tracked, ...done.concat([Infinity]));
      for (let m = it.firstMiles || iv.miles; m < known - 250 && m < (p.nextMiles || Infinity); m += iv.miles) put(m, 'before');
      // next and later: counted from when it was really done
      if (p.nextMiles != null) {
        put(p.nextMiles, p.nextMiles <= cur ? 'overdue' : 'later');
        for (let m = p.nextMiles + iv.miles; m <= maxM; m += iv.miles) put(m, 'later');
      }
    });
    const list = [...map.entries()].sort((a, b) => a[0] - b[0]).map(([miles, items]) => ({ miles, items }));
    return { list, timeOnly, cur, estimated: cm.estimated };
  }

  /* ---------- shop list matching ---------- */
  const SYN = {
    oil: ['oil', 'aceite', 'lube'], rotate: ['rotat', 'rotación', 'rotacion', 'tire', 'llanta'], brakes: ['brake pad', 'pads', 'rotor', 'disc', 'pastilla', 'disco', 'frenos'],
    cabin: ['cabin', 'cabina', 'pollen'], airfilter: ['engine air', 'air filter', 'filtro de aire del motor', 'filtro de aire'], coolant: ['coolant', 'antifreeze', 'radiator flush', 'refrigerante', 'anticongelante'],
    plugs: ['spark', 'plug', 'bujía', 'bujia', 'tune'], brakefluid: ['brake fluid', 'líquido de frenos', 'liquido de frenos', 'brake flush'], battery: ['battery', 'batería', 'bateria'],
    wipers: ['wiper', 'limpiaparabrisas', 'plumas'], belts: ['belt', 'banda', 'serpentine'], atf: ['transmission', 'transmisión', 'transmision', 'atf'], 'atf-severe': ['transmission', 'transmisión', 'atf'],
    translkg: ['transmission leak'], fuelfilter: ['fuel filter', 'filtro de combustible'], def: ['def', 'diesel exhaust fluid', 'adblue'], exhaust: ['exhaust', 'escape', 'muffler'],
    chassis: ['suspension', 'steering', 'alignment check', 'ball joint', 'suspensión', 'dirección', 'rótula'], fluids: ['fluid level', 'top off', 'top up', 'líquidos'],
    fuellines: ['fuel line', 'gas cap', 'tapón'], brakelines: ['brake line', 'brake hose'], coolantcheck: ['cooling system', 'radiator'], evcoolant: ['battery coolant'], acdesiccant: ['desiccant']
  };
  function matchSuggestion(car, text) {
    const t = text.toLowerCase().trim();
    if (!t) return null;
    let best = null;
    (car.items || []).forEach(it => {
      let score = 0;
      const names = [it.en, it.es].map(s => s.toLowerCase());
      names.forEach(n => { if (t.includes(n) || n.includes(t)) score = Math.max(score, 3); });
      (SYN[it.id] || []).forEach(k => { if (t.includes(k)) score = Math.max(score, k.length > 5 ? 2.5 : 2); });
      const words = t.split(/\W+/).filter(w => w.length > 3);
      const hit = words.filter(w => names.some(n => n.includes(w))).length;
      if (hit) score = Math.max(score, hit / words.length * 2);
      if (score >= 1.4 && (!best || score > best.score)) best = { it, score };
    });
    return best && best.it;
  }

  /* ---------- free data sources (called straight from the phone) ---------- */
  const FE = 'https://www.fueleconomy.gov/ws/rest/vehicle';
  const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles';
  const NHTSA = 'https://api.nhtsa.gov';
  async function getJSON(url, opts = {}) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), opts.timeout || 15000);
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctl.signal });
      if (!r.ok) {
        // NHTSA answers 400 with an empty list when a model has no recalls
        if (opts.okOn400 && r.status === 400) { const j = await r.json().catch(() => null); if (j && Array.isArray(j.results)) return j; }
        throw new Error('HTTP ' + r.status);
      }
      return await r.json();
    } finally { clearTimeout(t); }
  }
  /* Car brands sold new in the US, for the NHTSA backup list */
  const NH_MAKES = ['Acura', 'Alfa Romeo', 'Audi', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler', 'Dodge', 'Fiat', 'Ford', 'Genesis', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus', 'Lincoln', 'Lucid', 'Mazda', 'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan', 'Polestar', 'Porsche', 'Ram', 'Rivian', 'Scion', 'Subaru', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo'];
  const asList = x => (x == null ? [] : Array.isArray(x) ? x : [x]);
  /* Cache menu lists so drop-downs work offline after first use */
  async function cached(key, fn) {
    const k = 'fmm.cache.' + key;
    try { const v = await fn(); try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return v; }
    catch (e) { const s = localStorage.getItem(k); if (s) return JSON.parse(s); throw e; }
  }
  const api = {
    years: () => cached('years', async () => asList((await getJSON(FE + '/menu/year')).menuItem).map(m => m.value)),
    makes: y => cached('makes.' + y, async () => asList((await getJSON(FE + '/menu/make?year=' + y)).menuItem).map(m => m.value)),
    models: (y, mk) => cached('models.' + y + mk, async () => asList((await getJSON(FE + '/menu/model?year=' + y + '&make=' + encodeURIComponent(mk))).menuItem).map(m => m.value)),
    options: (y, mk, md) => cached('opts.' + y + mk + md, async () => asList((await getJSON(FE + '/menu/options?year=' + y + '&make=' + encodeURIComponent(mk) + '&model=' + encodeURIComponent(md))).menuItem).map(m => ({ text: m.text, id: m.value }))),
    vehicle: id => cached('veh.' + id, () => getJSON(FE + '/' + id)),
    /* Backup when fueleconomy.gov is down: model names from NHTSA vPIC (no engine list) */
    nhModels: (y, mk) => cached('nhm.' + y + mk, async () => {
      // cars, trucks and SUVs/vans only (leaves out motorcycles, trailers, buses)
      const lists = await Promise.all(['car', 'truck', 'mpv'].map(vt => getJSON(VPIC + '/GetModelsForMakeYear/make/' + encodeURIComponent(mk) + '/modelyear/' + y + '/vehicletype/' + vt + '?format=json')));
      const names = lists.flatMap(j => asList(j.Results)).filter(r => norm(r.Make_Name) === norm(mk)).map(r => String(r.Model_Name || '').trim()).filter(Boolean);
      return [...new Set(names)].sort((a, b) => a.localeCompare(b));
    }),
    decodeVin: async vin => (await getJSON(VPIC + '/DecodeVinValues/' + encodeURIComponent(vin) + '?format=json')).Results[0],
    recalls: async (mk, md, y) => (await getJSON(NHTSA + '/recalls/recallsByVehicle?make=' + encodeURIComponent(mk) + '&model=' + encodeURIComponent(md) + '&modelYear=' + y, { okOn400: true })).results || []
  };

  function fuelFromFE(v) {
    const a = (v.atvType || '').toLowerCase(), f = (v.fuelType || '').toLowerCase();
    if (a === 'ev' || f === 'electricity') return 'ev';
    if (a.includes('plug-in')) return 'phev';
    if (a.includes('hybrid')) return 'hybrid';
    if (a === 'diesel' || f.includes('diesel')) return 'diesel';
    return 'gas';
  }
  function fuelFromVin(r) {
    const e = (r.ElectrificationLevel || '').toLowerCase(), f = (r.FuelTypePrimary || '').toLowerCase();
    if (e.includes('bev') || f.includes('electric')) return 'ev';
    if (e.includes('phev')) return 'phev';
    if (e.includes('hev')) return 'hybrid';
    if (f.includes('diesel')) return 'diesel';
    return 'gas';
  }
  /* Fuel hinted by the model name ("RAV4 Prime (PHEV)", "Camry Hybrid"); null when the name says nothing */
  function fuelFromName(name) {
    const s = String(name || '').toLowerCase();
    if (/\b(phev|phv|prime|plug-?in|4xe|energi)\b/.test(s)) return 'phev';
    if (/\b(hybrid|hev)\b/.test(s)) return 'hybrid';
    if (/\b(ev|electric)\b|mach-e|lightning/.test(s)) return 'ev';
    return null;
  }
  /* Cars saved earlier: fix a fuel the model name contradicts, and move to a better schedule
     (exact over brand over typical) when the table has one now. Done history, ignores and edits are kept. */
  const KIND_RANK = { exact: 3, brand: 2, typical: 1 };
  function upgradeCar(table, car) {
    if (!car || car.example) return false;
    let changed = false;
    const hint = fuelFromName([car.model, car.baseModel, car.engine].join(' '));
    if ((car.fuel || 'gas') === 'gas' && hint && hint !== 'gas') { car.fuel = hint; changed = true; }
    if (car.scheduleKey === 'manual') return changed;
    const fresh = Object.assign({}, car, { items: null });
    buildSchedule(table, fresh);
    const better = (KIND_RANK[fresh.scheduleKind] || 0) > (KIND_RANK[car.scheduleKind] || 0);
    if (!changed && !better) return false;
    const old = {}; (car.items || []).forEach(it => { old[it.id] = it; });
    fresh.items.forEach(it => {
      const o = old[it.id]; if (!o) return;
      if (o.source === 'edited') IV.concat(['source', 'sourceDate', 'origSource']).forEach(k => { it[k] = o[k]; });
      Object.keys(o).forEach(k => { if (!(k in it)) it[k] = o[k]; });
    });
    ['scheduleKey', 'scheduleLabel', 'manualUrl', 'ownerSite', 'sourceTitle', 'scheduleNotes', 'scheduleKind', 'brandName', 'items'].forEach(k => { car[k] = fresh[k]; });
    return true;
  }
  function validVin(v) { return /^[A-HJ-NPR-Z0-9]{17}$/i.test(v); }

  async function refreshRecalls(car, force) {
    car.recalls = car.recalls || { list: [] };
    const age = car.recalls.checkedAt ? Date.now() - new Date(car.recalls.checkedAt).getTime() : Infinity;
    if (!force && age < DAY) return { ok: true, cached: true };
    try {
      const res = await api.recalls(car.make, car.baseModel || car.model, car.year);
      const old = new Map(car.recalls.list.map(r => [r.id, r]));
      car.recalls.list = res.map(r => {
        const prev = old.get(r.NHTSACampaignNumber) || {};
        return {
          id: r.NHTSACampaignNumber, component: r.Component || '', summary: r.Summary || '', consequence: r.Consequence || '', remedy: r.Remedy || '',
          date: r.ReportReceivedDate || '', parkIt: !!r.parkIt, ota: !!r.overTheAirUpdate, fixed: !!prev.fixed, fixedDate: prev.fixedDate || null
        };
      });
      car.recalls.checkedAt = new Date().toISOString(); car.recalls.error = null;
      return { ok: true };
    } catch (e) {
      car.recalls.error = String(e.message || e);
      return { ok: false };
    }
  }
  /* "FUEL SYSTEM, GASOLINE:DELIVERY:FUEL PUMP" -> "Fuel pump" */
  function recallShort(c) {
    const parts = String(c || '').split(/[:,]/).map(s => s.trim()).filter(Boolean);
    const last = parts[parts.length - 1] || 'Safety issue';
    const s = last.replace(/\//g, ', ').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /* ---------- manual text parser (no AI, just patterns; the person checks each row) ---------- */
  function parseManual(text) {
    const lines = text.replace(/\r/g, '').split('\n').map(s => s.replace(/[■•●▪◦□☐_]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
    const numRe = /(\d{1,3}(?:[,.]\d{3})+|\d{4,6})\s*(mi\b|miles|millas|km\b|kilometers|kilómetros)/i;
    const moRe = /(\d{1,3})\s*(?:months|month|mos?\b|meses|mes\b)/i;
    const yrRe = /(\d{1,2})\s*(?:years|year|yrs?\b|años|año\b)/i;
    const toNum = s => parseInt(String(s).replace(/[,.]/g, ''), 10);
    const items = new Map();
    let header = null;
    const add = (name, miles, months, action) => {
      name = name.replace(/\([^)]*\)/g, ' ').replace(/\s+(or|o|and|y|at|a)\s*$/i, '').replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').replace(/^[\-–:;,. ]+|[\-–:;,. ]+$/g, '').replace(/\s+(or|o)$/i, '').trim();
      if (name.length < 4 || name.length > 80) return;
      if (/^(every|cada|or|o|miles|months|whichever)/i.test(name)) return;
      const k = name.toLowerCase();
      if (!items.has(k)) items.set(k, { name, miles: new Set(), months: new Set(), action });
      const x = items.get(k);
      if (miles) x.miles.add(miles);
      if (months) x.months.add(months);
    };
    for (const ln of lines) {
      const mm = numRe.exec(ln), mo = moRe.exec(ln), yr = yrRe.exec(ln);
      const months = mo ? +mo[1] : yr ? +yr[1] * 12 : null;
      const miles = mm ? (/^k/i.test(mm[2]) ? Math.round(toNum(mm[1]) * 0.621371 / 100) * 100 : toNum(mm[1])) : null;
      const rest = ln.replace(numRe, '').replace(moRe, '').replace(yrRe, '').replace(/\b(every|or|whichever comes first|cada|lo que ocurra primero|at|a los|de)\b/gi, ' ').replace(/\s+/g, ' ').trim();
      const action = /replace|change|renew|cambiar|reemplazar|sustituir/i.test(ln) ? 'replace' : 'inspect';
      if ((miles || months) && rest.replace(/[^a-záéíóúñ]/gi, '').length < 4) { header = { miles, months }; continue; }
      if (miles || months) { add(rest, miles, months, action); continue; }
      if (header && /[a-z]/i.test(ln) && /(replace|inspect|check|rotate|change|adjust|tighten|cambiar|revisar|inspeccionar|rotar|reemplazar|apretar)/i.test(ln)) add(ln, header.miles, header.months, action);
    }
    const interval = set => {
      const v = [...set].sort((a, b) => a - b);
      if (!v.length) return { every: null, first: null };
      if (v.length === 1) return { every: v[0], first: null };
      let gap = Infinity; for (let i = 1; i < v.length; i++) gap = Math.min(gap, v[i] - v[i - 1]);
      return { every: gap, first: v[0] !== gap ? v[0] : null };
    };
    return [...items.values()].map(x => {
      const m = interval(x.miles), mo = interval(x.months);
      return { use: true, name: x.name, miles: m.every, firstMiles: m.first, months: mo.every, firstMonths: mo.first, action: x.action, hits: x.miles.size + x.months.size };
    });
  }

  /* Automatic: put the manual's numbers onto the car's matching items, keep the rest, add new "replace" items.
     Returns what changed so the screen can say it (and Undo can put it back). */
  function applyManual(car, rows, url) {
    const today = todayISO(), used = new Set(), changed = [], added = [];
    /* safety checks, because reading manuals by pattern is never perfect:
       a number far from what the car already has (under half or over 2.5x) is probably a misread or a hard-use line, so it is skipped */
    const sane = (it, r) => { const a = it.miles && r.miles ? r.miles / it.miles : it.months && r.months ? r.months / it.months : 1; return a > 0.5 && a < 2.5; };
    const PART = /(filter|fluid|oil|plug|belt|coolant|battery|hose|tire|brake|pad|wiper|valve|chain|differential|transfer|gear|desiccant|boot|joint|aceite|filtro|l[ií]quido|buj[ií]a|banda|refrigerante|bater[ií]a|llanta|freno)/i;
    const JUNK = /(should|may|necessary|specified|refer|thereafter|initial|interval|leakage|deteriorat|damage|life|any|parts|connections|if |more|less|when|see|page)/i;
    const cleanName = n => /^[A-Za-zÁÉÍÓÚáéíóúñÑ ,'()\-]+$/.test(n) && n.split(' ').length >= 2 && n.split(' ').length <= 6 && PART.test(n) && !JUNK.test(n);
    /* several manual lines can match one item (normal, hard use, a footnote): keep the one seen most often */
    const best = new Map();
    for (const r of rows) {
      if (!r.miles && !r.months) continue;
      const it = matchSuggestion(car, r.name);
      if (!it || !(it.action === r.action || it.id === 'rotate')) continue;
      const b = best.get(it.id);
      if (!b || (r.hits || 0) > (b.hits || 0)) best.set(it.id, r);
    }
    for (const r of rows) {
      if (!r.miles && !r.months) continue;
      const it = matchSuggestion(car, r.name);
      if (it && best.get(it.id) === r && !used.has(it.id) && sane(it, r)) {
        used.add(it.id);
        Object.assign(it, { miles: r.miles || null, months: r.months || null, firstMiles: r.firstMiles || null, firstMonths: r.firstMonths || null,
          source: 'manual', sourceUrl: url || '', sourceDate: today });
        it.orig = { miles: it.miles, months: it.months };
        changed.push(it.en);
      } else if (!it && r.action === 'replace' && (r.hits || 0) >= 2 && cleanName(r.name.trim())) {
        const name = r.name.charAt(0).toUpperCase() + r.name.slice(1);
        const x = { id: 'm-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30), en: name, es: name, action: 'replace',
          miles: r.miles || null, months: r.months || null, firstMiles: r.firstMiles || null, firstMonths: r.firstMonths || null,
          source: 'manual', sourceUrl: url || '', sourceDate: today, why_en: '', why_es: '', ask_en: name, ask_es: name };
        x.orig = { miles: x.miles, months: x.months };
        if (!car.items.some(i => i.id === x.id)) { car.items.push(x); added.push(name); }
      }
    }
    if (changed.length || added.length) { car.scheduleKind = 'manual'; if (url) car.manualUrl = url; }
    return { changed, added };
  }

  /* ---------- calendar file (free reminders that work with the app closed) ---------- */
  function ics(state, lang, T) {
    const esc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const d8 = d => isoDate(d).replace(/-/g, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Find My Maintenance//EN', 'CALSCALE:GREGORIAN'];
    const now = new Date();
    state.cars.forEach(car => {
      rows(car, now).rows.forEach(r => {
        if (r.kind !== 'item' || r.p.ignored || !r.p.expectedDate) return;
        const when = r.p.expectedDate < now ? now : r.p.expectedDate;
        if (when - now > 400 * DAY) return;
        const name = lang === 'es' ? r.item.es : r.item.en;
        const end = new Date(when.getTime() + DAY);
        lines.push('BEGIN:VEVENT', 'UID:' + car.id + '-' + r.item.id + '@findmymaintenance', 'DTSTAMP:' + d8(now) + 'T000000Z',
          'DTSTART;VALUE=DATE:' + d8(when), 'DTEND;VALUE=DATE:' + d8(end), 'SUMMARY:' + esc(name + ' · ' + carName(car)),
          'DESCRIPTION:' + esc((lang === 'es' ? r.item.ask_es : r.item.ask_en) || ''),
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(name), 'TRIGGER:-P14D', 'END:VALARM',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(name), 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  function carName(car) { return car.nickname || [car.year, car.make, car.baseModel || car.model].join(' '); }

  /* ---------- example car (for trying the app) ---------- */
  function exampleCar(table) {
    const now = new Date();
    const ago = days => isoDate(new Date(now.getTime() - days * DAY));
    const car = { id: uid(), example: true, year: 2023, make: 'Toyota', model: 'Camry', baseModel: 'Camry', engine: '2.5L 4-cyl, automatic', engineL: 2.5, fuel: 'gas', mpg: 32, drive: 'normal', vin: '', addedAt: ago(200), readings: [], recalls: { list: [] } };
    buildSchedule(table, car);
    addReading(car, 26200, ago(200), 'setup');
    addReading(car, 31100, ago(60), 'manual');
    addReading(car, 33480, ago(5), 'manual');
    const done = { oil: [23180, 250], rotate: [28880, 110], brakes: [28880, 110], fluids: [28880, 110], wipers: [28880, 110], floormat: [28880, 110], cabin: [24000, 240], chassis: [23200, 250], brakelines: [23200, 250], coolantcheck: [23200, 250], exhaust: [23200, 250], airfilter: [9800, 560], translkg: [9800, 560], fuellines: [9800, 560], battery: [21000, 330] };
    const log = [];
    car.items.forEach(it => {
      const d = done[it.id];
      if (d) { it.lastMiles = d[0]; it.lastDate = ago(d[1]); }
    });
    [[23180, 250, 'oil', 89.95, 'Toyota dealer'], [28880, 110, 'rotate', 25, 'Tire shop'], [21000, 330, 'battery', 0, 'Auto parts store']].forEach(([mi, d, id, cost, where]) => {
      const it = car.items.find(x => x.id === id);
      log.push({ id: uid(), carId: car.id, itemId: id, what: it.en, whatEs: it.es, date: ago(d), miles: mi, cost, where, notes: '', example: true });
    });
    return { car, log };
  }

  window.FMM = { DEMO, DAY, MONTH_DAYS, uid, todayISO, isoDate, parseDate, addMonths, daysBetween, load, save, get saveError() { return saveError; }, loadTable, buildSchedule, findResearched,
    NH_MAKES, milesPerMonth, currentMiles, lastReading, addReading, plan, rows, alerts, markDone, milestones, intervals, applies, matchSuggestion, api, fuelFromFE, fuelFromVin, fuelFromName, upgradeCar, validVin,
    refreshRecalls, recallShort, parseManual, applyManual, ics, carName, exampleCar };
})();
