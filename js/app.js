/* Find My Maintenance: screens and buttons. */
(function () {
  'use strict';
  const F = window.FMM;
  const S = F.load();
  let TABLE = null;
  const $app = document.getElementById('app'), $nav = document.getElementById('nav'), $modal = document.getElementById('modal'), $toast = document.getElementById('toast');

  /* ---------- words ---------- */
  const lang = () => (S.lang === 'es' || (!S.lang && (navigator.language || '').startsWith('es'))) ? 'es' : 'en';
  function t(k, v) {
    let s = (I18N[lang()][k] != null ? I18N[lang()][k] : I18N.en[k]);
    if (s == null) return k;
    if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); });
    return s;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = () => lang() === 'es' ? 'es-US' : 'en-US';
  const n0 = n => Math.round(n).toLocaleString(loc());
  const money = n => (n || 0).toLocaleString(loc(), { style: 'currency', currency: 'USD' });
  const fdate = d => F.parseDate(d).toLocaleDateString(loc(), { month: 'short', day: 'numeric', year: 'numeric' });
  const iname = it => lang() === 'es' ? (it.es || it.en) : it.en;
  function about(days) {
    days = Math.max(0, days);
    if (days < 1.5) return t('aboutDay');
    if (days < 10) return t('aboutDays', { n: Math.round(days) });
    if (days < 45) { const w = Math.round(days / 7); return w <= 1 ? t('aboutWeek') : t('aboutWeeks', { n: w }); }
    if (days < 330) { const m = Math.round(days / F.MONTH_DAYS); return m <= 1 ? t('aboutMonth') : t('aboutMonths', { n: m }); }
    const y = Math.round(days / 365); return y <= 1 ? t('aboutYear') : t('aboutYears', { n: y });
  }
  function ago(days) {
    if (days < 1) return t('today');
    if (days < 2) return t('yesterday');
    if (days < 14) return t('daysAgo', { n: Math.floor(days) });
    if (days < 60) return t('weeksAgo', { n: Math.floor(days / 7) });
    return t('monthsAgo', { n: Math.floor(days / F.MONTH_DAYS) });
  }
  function dueText(p) {
    if (p.status === 'overdue') {
      if (p.milesLeft != null && p.milesLeft <= 0) return t('overdueMi', { mi: n0(-p.milesLeft), at: n0(p.nextMiles) });
      return t('overdueTime', { t: about(-p.daysLeft) });
    }
    if (p.status === 'soon' && p.milesLeft != null) return t('inMiOrTime', { mi: n0(p.milesLeft), t: about(p.effDays) });
    if (p.effDays < 365 || p.nextMiles == null) return t('inTime', { t: about(p.effDays) });
    return t('atMi', { at: n0(p.nextMiles), mi: n0(p.milesLeft) });
  }
  const SRC = { manual: 'srcManual', website: 'srcWebsite', brand: 'srcBrand', typical: 'srcTypical', edited: 'srcEdited' };
  const fuelWord = f => t({ gas: 'fuelGas', hybrid: 'fuelHybrid', phev: 'fuelPhev', diesel: 'fuelDiesel', ev: 'fuelEv' }[f] || 'fuelGas');

  /* ---------- icons ---------- */
  const sv = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const I = {
    bell: s => sv('<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>', s),
    car: s => sv('<path d="M5 11l1.4-4.6A2 2 0 018.3 5h7.4a2 2 0 011.9 1.4L19 11"/><path d="M4 11h16a1 1 0 011 1v5H3v-5a1 1 0 011-1z"/><path d="M5.5 17v2h2.5v-2M16 17v2h2.5v-2"/><circle cx="7" cy="14" r="1"/><circle cx="17" cy="14" r="1"/>', s),
    log: s => sv('<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>', s),
    plus: s => sv('<path d="M12 5v14M5 12h14"/>', s),
    check: s => sv('<path d="M5 13l4 4L19 7"/>', s),
    gear: s => sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>', s),
    back: s => sv('<path d="M15 18l-6-6 6-6"/>', s),
    x: s => sv('<path d="M6 6l12 12M18 6L6 18"/>', s),
    share: s => sv('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v8h14v-8"/>', s),
    addSq: s => sv('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>', s),
    dots: s => sv('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', s),
    install: s => sv('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 7v6M9 10l3 3 3-3"/><path d="M8 20h8"/>', s),
    down: s => sv('<path d="M12 4v12M7 11l5 5 5-5"/><path d="M5 20h14"/>', s),
    camera: s => sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', s),
    cal: s => sv('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', s),
    book: s => sv('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>', s),
    phone: s => sv('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', s)
  };

  /* ---------- state helpers ---------- */
  const persist = () => { if (!F.save(S)) toast(lang() === 'es' ? 'No se pudo guardar: el aparato está lleno. Guarda un respaldo y borra fotos.' : 'Could not save: this device is full. Save a backup and remove photos.'); };
  const car = () => S.cars.find(c => c.id === S.currentCarId) || S.cars[0] || null;
  const findItem = (c, id) => (c.items || []).find(i => i.id === id);
  const snapshot = () => JSON.stringify(S);
  function restore(snap) { const o = JSON.parse(snap); Object.keys(S).forEach(k => delete S[k]); Object.assign(S, o); persist(); render(); }

  /* ---------- theme ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const th = S.theme === 'system' ? (mq.matches ? 'dark' : 'light') : S.theme;
    document.documentElement.dataset.theme = th;
    document.documentElement.dataset.scheme = S.scheme || 'graphite';
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (th === 'dark' ? '#10131a' : '#f6f2eb');
  }
  /* color schemes: [id, English name, Spanish name, light background, light main, dark background, dark main] */
  const SCHEMES = [
    ['graphite', 'Warm Graphite', 'Grafito cálido', '#f6f2eb', '#2b2f36', '#10131a', '#5aa9ff'],
    ['ocean', 'Ocean Blue', 'Azul océano', '#eef3f8', '#1d5fa0', '#0b1622', '#6cb8ff'],
    ['plum', 'Plum', 'Ciruela', '#f6f2f7', '#5b2a78', '#130f17', '#c39bf0'],
    ['teal', 'Deep Teal', 'Verde azulado', '#f0f5f4', '#0e5a5f', '#0c1515', '#5fd0d4'],
    ['contrast', 'High Contrast', 'Alto contraste', '#ffffff', '#000000', '#000000', '#ffffff']
  ];
  mq.addEventListener && mq.addEventListener('change', applyTheme);

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg, undoSnap) {
    clearTimeout(toastTimer);
    $toast.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span>${undoSnap ? `<button data-act="undo">${t('undo')}</button>` : ''}</div>`;
    $toast._undo = undoSnap || null;
    toastTimer = setTimeout(() => { $toast.innerHTML = ''; $toast._undo = null; }, undoSnap ? 10000 : 3500);
  }

  /* ---------- layout pieces ---------- */
  const langSwitch = () => `<div class="lang" role="group" aria-label="Language / Idioma"><button data-act="lang" data-v="en" aria-pressed="${lang() === 'en'}">EN</button><button data-act="lang" data-v="es" aria-pressed="${lang() === 'es'}">ES</button></div>`;
  function top(title, opts = {}) {
    const n = F.alerts(S).length;
    const inst = deferredInstall && !isStandalone() ? `<button class="brand-install" data-act="installNow">${I.down(16)} ${t('installApp')}</button>` : '';
    return `${opts.logo ? `<div class="brand"><img class="logo" src="icons/icon.svg" alt="" width="28" height="28"><span>Find My Maintenance</span>${inst}</div>` : ''}<div class="top">${opts.back ? `<a class="iconbtn" href="${opts.back}" aria-label="${t('back')}">${I.back()}</a>` : ''}<h1>${esc(title)}</h1>${langSwitch()}${opts.gear ? `<a class="iconbtn" href="#/settings" aria-label="${t('settings')}">${I.gear()}</a>` : ''}${opts.bell ? `<a class="iconbtn" href="#/alerts" aria-label="${t('tAlerts')}: ${n}">${I.bell()}${n ? `<span class="badge">${n}</span>` : ''}</a>` : ''}</div>`;
  }
  function tabs(active) {
    const n = F.alerts(S).length;
    const tab = (id, href, icon, label, badge) => `<a href="${href}" ${active === id ? 'aria-current="page"' : ''}>${icon}${label}${badge ? `<span class="badge">${badge}</span>` : ''}</a>`;
    return `<div class="in">${tab('garage', '#/garage', I.car(), t('tGarage'))}${tab('log', '#/log', I.log(), t('tLog'))}${tab('alerts', '#/alerts', I.bell(), t('tAlerts'), n)}${tab('add', '#/add', I.plus(), t('tAdd'))}</div>`;
  }
  const statusBadge = st => `<span class="status s-${st}">${t(st.toUpperCase())}</span>`;
  function itemRow(c, r) {
    if (r.kind === 'recall') {
      return `<div class="item"><div class="head"><a class="name" href="#/recall/${esc(r.id)}"><b>${lang() === 'es' ? 'Retiro de seguridad abierto' : 'Open safety recall'}</b><span>${esc(t('recallLine', { c: F.recallShort(r.recall.component) }))}</span></a><button class="check" data-act="done" data-kind="recall" data-id="${esc(r.id)}" aria-label="${t('hadFixed')}">${I.check()}</button></div><div class="row">${statusBadge('recall')}<div style="flex:1"></div><span class="tag">${t('safetyItem')}</span></div></div>`;
    }
    const p = r.p, it = r.item;
    return `<div class="item"><div class="head"><a class="name" href="#/item/${esc(it.id)}"><b>${esc(iname(it))}</b><span>${esc(dueText(p))}${p.snoozed ? ' · ' + esc(t('SNOOZED', { d: fdate(it.snoozeUntil) })) : ''}</span></a><button class="check" data-act="done" data-kind="item" data-id="${esc(it.id)}" aria-label="${t('markDone')}: ${esc(iname(it))}">${I.check()}</button></div><div class="row">${statusBadge(p.status)}<div class="bar"><i class="b-${p.status}" style="width:${Math.round(p.frac * 100)}%"></i></div><button class="linkbtn" data-act="ignore" data-id="${esc(it.id)}">${t('ignore')}</button></div></div>`;
  }

  /* ---------- screens ---------- */
  const views = {};
  let showIgnored = false;

  views.garage = () => {
    const c = car();
    if (!c) {
      return top(t('myGarage'), { gear: true, bell: true, logo: true }) + `<div class="card hero"><img class="logo-big" src="icons/icon.svg" alt="Find My Maintenance" width="96" height="96"><h2>${t('noCarsTitle')}</h2><p class="muted" style="margin:0">${t('noCarsText')}</p><a class="btn primary block" href="#/add">${t('addCarBtn')}</a><button class="btn softb block" data-act="example">${t('tryExample')}</button></div>`;
    }
    const { rows, cm } = F.rows(c);
    const active = rows.filter(r => r.kind === 'recall' || !r.p.ignored);
    const ignored = rows.filter(r => r.kind === 'item' && r.p.ignored);
    const urgent = active.find(r => (r.status === 'recall' || r.status === 'overdue') && !(r.p && r.p.snoozed));
    let h = top(t('myGarage'), { gear: true, bell: true, logo: true });
    if (S.cars.length > 1) {
      h += `<div class="row wrap" role="group" aria-label="${t('switchCar')}">${S.cars.map(x => `<button class="btn ${x.id === c.id ? 'primary' : 'ghost'}" data-act="car" data-id="${x.id}">${esc(F.carName(x))}</button>`).join('')}</div>`;
    }
    if (!navigator.onLine) h += `<div class="note">${t('offline')}</div>`;
    if (urgent) {
      const msg = urgent.kind === 'recall' ? t('bannerRecall', { c: F.recallShort(urgent.recall.component) }) : t('bannerOverdue', { item: iname(urgent.item) }) + ' ' + dueText(urgent.p) + '.';
      h += `<a class="banner" role="status" href="${urgent.kind === 'recall' ? '#/recall/' + esc(urgent.id) : '#/item/' + esc(urgent.id)}">${I.bell(22)}<div><b>${esc(msg)}</b> ${t('tapToSee')}</div></a>`;
    }
    const staleDays = S.reminders.weekly ? 7 : 14;
    if (cm.daysSince >= 45) h += `<div class="note warn row between"><span>${t('estOld')}</span><a class="btn outline" href="#/update">${t('updateMiles')}</a></div>`;
    else if (cm.daysSince >= staleDays) h += `<div class="note row between"><span>${t('milesStale', { ago: ago(cm.daysSince) })}</span><a class="btn outline" href="#/update">${t('updateMiles')}</a></div>`;
    const sub = [c.engine, fuelWord(c.fuel)].filter(Boolean).join(', ');
    h += `<div class="card"><div class="row between"><div><div class="carname">${esc(F.carName(c))}</div><div class="small muted">${esc(sub)}</div></div><span class="caricon">${I.car(36)}</span></div>
      <div class="row between"><div><div class="small muted">${cm.estimated ? t('mileageEstimated') : t('mileageUpdated', { ago: ago(cm.daysSince) })}</div><div class="big">${n0(cm.miles)} mi</div>${cm.estimated ? `<div class="tiny muted">${t('estFrom', { mi: n0(cm.reading.miles), ago: ago(cm.daysSince) })}</div>` : ''}</div><a class="btn outline" href="#/update">${t('updateMiles')}</a></div>
      <div class="grid2"><a class="btn softb" href="#/schedule">${t('fullSchedule')}</a><a class="btn primary" href="#/shop">${t('shopList')}</a></div></div>`;
    const groups = [['needsAttention', active.filter(r => r.status === 'recall' || r.status === 'overdue')], ['dueSoon', active.filter(r => r.status === 'soon')], ['comingUp', active.filter(r => r.status === 'later')]];
    groups.forEach(([k, list]) => { if (list.length) h += `<div class="sect">${t(k)}</div>` + list.map(r => itemRow(c, r)).join(''); });
    if (ignored.length) {
      h += `<button class="card row between" data-act="toggleIgnored" style="text-align:left;min-height:52px"><b>${t('ignoredN', { n: ignored.length })}</b><span class="small muted">${showIgnored ? t('hide') : t('show')}</span></button>`;
      if (showIgnored) h += ignored.map(r => `<div class="item"><div class="head"><a class="name" href="#/item/${esc(r.item.id)}"><b>${esc(iname(r.item))}</b><span>${r.item.ignore.mode === 'never' ? t('ignoredNever') : t('ignoredUntil', { d: fdate(r.item.ignore.until) })}</span></a><button class="btn ghost" data-act="unignore" data-id="${esc(r.item.id)}">${t('bringBack')}</button></div></div>`).join('');
    }
    if (c.example) h += `<div class="note small">${t('exampleNote')}</div>`;
    return h;
  };

  /* ----- add a car ----- */
  let AF = null; // add-car form state
  function resetAF() { AF = { mode: 'menu', year: '', make: '', model: '', optId: '', vin: '', miles: '', drive: 'normal', nickname: '', years: [], makes: [], models: [], opts: [], err: '', vinMsg: '', busy: false, result: null, manual: { make: '', model: '', engine: '', fuel: 'gas' } }; }
  views.add = () => {
    if (!AF) resetAF();
    if (!AF.years.length && !AF.loadingYears) loadYears();
    const opt = (list, val, getV = x => x, getT = x => x) => `<option value="">${t('choose')}</option>` + list.map(x => `<option value="${esc(getV(x))}" ${String(getV(x)) === String(val) ? 'selected' : ''}>${esc(getT(x))}</option>`).join('');
    let h = top(t('addTitle'), { back: '#/garage' });
    if (AF.result) return h + resultCard();
    h += `<div class="card">`;
    if (AF.mode === 'menu') {
      h += `<label class="f">${t('year')}<select data-ch="af.year">${opt(AF.years, AF.year)}</select></label>
        <label class="f">${t('make')}<select data-ch="af.make" ${AF.makes.length ? '' : 'disabled'}>${opt(AF.makes, AF.make)}</select></label>
        <label class="f">${t('model')}<select data-ch="af.model" ${AF.models.length ? '' : 'disabled'}>${opt(AF.models, AF.model)}</select></label>
        <label class="f">${t('engine')}<select data-ch="af.optId" ${AF.opts.length ? '' : 'disabled'}>${opt(AF.opts, AF.optId, o => o.id, o => o.text)}</select></label>
        <button class="linkbtn" data-act="afMode" data-v="type" style="align-self:flex-start">${t('typeInstead')}</button>`;
    } else if (AF.mode === 'nh') {
      const m = AF.manual;
      h += `<div class="note warn small">${t('feBackup')}</div>
        <label class="f">${t('year')}<select data-ch="af.year">${opt(nhYears(), AF.year)}</select></label>
        <label class="f">${t('make')}<select data-ch="af.make">${opt(F.NH_MAKES, AF.make)}</select></label>
        <label class="f">${t('model')}<select data-ch="af.model" ${AF.models.length ? '' : 'disabled'}>${AF.nhLoading ? `<option>${t('modelsLoading')}</option>` : opt(AF.models, AF.model)}</select></label>
        ${AF.nhEmpty ? `<div class="note small">${t('noModels')}</div>` : ''}
        <label class="f">${t('engine')}<input data-in="af.manual.engine" value="${esc(m.engine)}" placeholder="2.0L 4-cyl"></label>
        <label class="f">${lang() === 'es' ? 'Combustible' : 'Fuel'}<select data-ch="af.manual.fuel">${['gas', 'hybrid', 'phev', 'diesel', 'ev'].map(f => `<option value="${f}" ${m.fuel === f ? 'selected' : ''}>${fuelWord(f)}</option>`).join('')}</select></label>
        <button class="linkbtn" data-act="afMode" data-v="type" style="align-self:flex-start">${t('typeInstead')}</button>`;
    } else {
      const m = AF.manual;
      h += `<label class="f">${t('year')}<input type="number" inputmode="numeric" data-in="af.year" value="${esc(AF.year)}" min="1980" max="2030"></label>
        <label class="f">${t('make')}<input data-in="af.manual.make" value="${esc(m.make)}"></label>
        <label class="f">${t('model')}<input data-in="af.manual.model" value="${esc(m.model)}"></label>
        <label class="f">${t('engine')}<input data-in="af.manual.engine" value="${esc(m.engine)}" placeholder="2.0L 4-cyl"></label>
        <label class="f">${lang() === 'es' ? 'Combustible' : 'Fuel'}<select data-ch="af.manual.fuel">${['gas', 'hybrid', 'phev', 'diesel', 'ev'].map(f => `<option value="${f}" ${m.fuel === f ? 'selected' : ''}>${fuelWord(f)}</option>`).join('')}</select></label>
        <button class="linkbtn" data-act="afMode" data-v="menu" style="align-self:flex-start">${t('choose')}</button>`;
    }
    h += `<label class="f">${t('vin')}<input data-in="af.vin" value="${esc(AF.vin)}" maxlength="17" autocapitalize="characters" autocomplete="off" spellcheck="false"><span class="help">${t('vinHelp')}</span></label>
      <button class="btn softb" data-act="vin" ${AF.busy ? 'disabled' : ''}>${t('lookUpVin')}</button>${AF.vinMsg ? `<div class="note small">${esc(AF.vinMsg)}</div>` : ''}
      <label class="f">${t('mileageNow')}<input type="number" inputmode="numeric" data-in="af.miles" value="${esc(AF.miles)}" placeholder="45000"></label>
      <div class="f" style="font-weight:700">${t('howDrive')}</div>
      <div class="seg"><button data-act="afDrive" data-v="normal" aria-pressed="${AF.drive === 'normal'}"><b>${t('normal')}</b><span>${t('normalHelp')}</span></button><button data-act="afDrive" data-v="severe" aria-pressed="${AF.drive === 'severe'}"><b>${t('severe')}</b><span>${t('severeHelp')}</span></button></div>
      ${AF.err ? `<div class="note bad">${esc(AF.err)}</div>` : ''}
      <button class="btn primary block" data-act="build" ${AF.busy ? 'disabled' : ''}>${AF.busy ? t('loading') : t('build')}</button></div>`;
    if (!S.cars.length) h += `<button class="btn softb block" data-act="example">${t('tryExample')}</button>`;
    return h;
  };
  function resultCard() {
    const { c, official, kind, recallsOk } = AF.result;
    const rc = (c.recalls.list || []).length;
    const schedNote = official ? `<div class="note ok">${esc(t('fromMaker', { n: c.items.length }))}<div class="tiny muted">${esc(c.sourceTitle || '')}</div></div>`
      : kind === 'brand' ? `<div class="note warn">${esc(t('brandWarn', { b: c.brandName || c.make }))}${c.sourceTitle ? `<div class="tiny muted">${esc(c.sourceTitle)}</div>` : ''}</div>`
      : `<div class="note warn">${esc(t('typicalWarn'))}</div>`;
    return `<div class="card"><h2>${t('found')}</h2><div class="row"><span class="caricon">${I.car(36)}</span><div><div class="carname">${esc(F.carName(c))}</div><div class="small muted">${esc([c.engine, fuelWord(c.fuel), c.mpg ? t(c.fuel === 'ev' ? 'mpge' : 'mpg', { n: c.mpg }) : ''].filter(Boolean).join(', '))}</div></div></div>
      ${schedNote}${c.scheduleNotes ? `<div class="note">${esc(c.scheduleNotes)}</div>` : ''}
      <div class="note ${!recallsOk ? 'warn' : rc ? 'bad' : 'ok'}">${!recallsOk ? t('recallsDown') : rc ? t('recallsFound', { n: rc }) : t('noRecalls')}</div>
      <a class="btn primary block" href="#/garage" data-act="afDone">${t('myGarage')}</a>${official ? '' : `<a class="btn softb block" href="#/manual">${t('addFromManual')}</a>`}</div>`;
  }
  async function loadYears() {
    AF.loadingYears = true;
    try { AF.years = await F.api.years(); render(); }
    catch (e) { toNh(); }
  }
  /* fueleconomy.gov is down: switch to the NHTSA list (year, make, model), keeping what was already picked */
  const nhYears = () => { const y = new Date().getFullYear() + 1; return Array.from({ length: y - 1989 }, (_, i) => String(y - i)); };
  function toNh() {
    AF.feDown = true;
    if (AF.mode === 'nh') return;
    const keepMake = F.NH_MAKES.find(m => m.toLowerCase() === String(AF.make).toLowerCase()) || '';
    AF.mode = 'nh'; AF.err = ''; AF.make = keepMake; AF.model = AF.optId = ''; AF.models = AF.opts = [];
    if (AF.year && AF.make) loadNhModels(); else render();
  }
  async function loadNhModels() {
    AF.nhLoading = true; AF.nhEmpty = false; AF.models = []; render();
    try { AF.models = await F.api.nhModels(AF.year, AF.make); AF.nhEmpty = !AF.models.length; }
    catch (e) { AF.mode = 'type'; AF.manual.make = AF.make; AF.err = t('srcDown', { src: 'fueleconomy.gov / NHTSA' }); }
    AF.nhLoading = false; render();
  }
  async function afChange(field, val) {
    AF.err = '';
    if (AF.mode === 'nh') {
      if (field === 'year') { AF.year = val; AF.model = ''; if (AF.make && val) return loadNhModels(); AF.models = []; }
      if (field === 'make') { AF.make = val; AF.model = ''; if (AF.year && val) return loadNhModels(); AF.models = []; }
      if (field === 'model') { AF.model = val; const h = F.fuelFromName(val); if (h) AF.manual.fuel = h; }
      render(); return;
    }
    if (field === 'year') { AF.year = val; AF.make = AF.model = AF.optId = ''; AF.makes = AF.models = AF.opts = []; if (AF.mode === 'menu' && val) { render(); try { AF.makes = await F.api.makes(val); } catch (e) { return toNh(); } } }
    if (field === 'make') { AF.make = val; AF.model = AF.optId = ''; AF.models = AF.opts = []; if (val) { render(); try { AF.models = await F.api.models(AF.year, val); } catch (e) { return toNh(); } } }
    if (field === 'model') { AF.model = val; AF.optId = ''; AF.opts = []; if (val) { render(); try { AF.opts = await F.api.options(AF.year, AF.make, val); if (AF.opts.length === 1) AF.optId = AF.opts[0].id; } catch (e) { AF.err = t('srcDown', { src: 'fueleconomy.gov' }); } } }
    if (field === 'optId') AF.optId = val;
    render();
  }
  async function lookupVin() {
    const v = (AF.vin || '').trim().toUpperCase();
    if (!F.validVin(v)) { AF.vinMsg = t('vinBad'); render(); return; }
    AF.busy = true; AF.vinMsg = t('loading'); render();
    try {
      const r = await F.api.decodeVin(v);
      if (!r.ModelYear || !r.Make) throw new Error('nodata');
      const engine = [r.DisplacementL ? (+r.DisplacementL).toFixed(1) + 'L' : '', r.EngineCylinders ? r.EngineCylinders + '-cyl' : ''].filter(Boolean).join(' ');
      AF.vinData = { year: +r.ModelYear, make: titleCase(r.Make), model: r.Model, trim: r.Trim || '', engineL: r.DisplacementL ? +r.DisplacementL : null, engine, fuel: F.fuelFromVin(r) };
      AF.mode = 'type'; AF.year = String(r.ModelYear);
      AF.manual = { make: AF.vinData.make, model: r.Model + (r.Trim ? ' ' + r.Trim : ''), engine, fuel: AF.vinData.fuel };
      AF.vinMsg = t('vinFound', { car: [r.ModelYear, AF.vinData.make, r.Model, r.Trim, engine].filter(Boolean).join(' ') });
    } catch (e) { AF.vinMsg = e.message === 'nodata' ? t('vinBad') : t('srcDown', { src: 'NHTSA vPIC' }); }
    AF.busy = false; render();
  }
  const titleCase = s => String(s || '').toLowerCase().replace(/\b[a-z]/g, m => m.toUpperCase());
  async function buildCar() {
    const miles = parseInt(String(AF.miles).replace(/\D/g, ''), 10);
    const year = parseInt(AF.year, 10);
    let make, model, baseModel, engine = '', engineL = null, fuel = 'gas', mpg = null, awd = null;
    if (AF.mode === 'menu') {
      if (!year || !AF.make || !AF.model) { AF.err = t('needYMM'); render(); return; }
      make = AF.make; model = AF.model; baseModel = AF.model;
      const o = AF.opts.find(x => x.id === AF.optId);
      if (o) engine = o.text;
    } else if (AF.mode === 'nh') {
      if (!year || !AF.make || !AF.model) { AF.err = t('needYMM'); render(); return; }
      make = AF.make; model = AF.model; baseModel = AF.model;
      engine = AF.manual.engine; fuel = AF.manual.fuel;
      const m = /(\d\.\d)\s*L/i.exec(engine || ''); if (m) engineL = +m[1];
    } else {
      make = AF.manual.make.trim(); model = AF.manual.model.trim(); baseModel = (AF.vinData && AF.vinData.model) || model;
      if (!year || !make || !model) { AF.err = t('needYMM'); render(); return; }
      engine = AF.manual.engine; fuel = AF.manual.fuel; engineL = AF.vinData && AF.vinData.engineL;
      const m = /(\d\.\d)\s*L/i.exec(engine); if (m) engineL = +m[1];
    }
    if (AF.mode !== 'menu' && fuel === 'gas') { const h = F.fuelFromName(model + ' ' + (engine || '')); if (h) fuel = h; }
    if (!miles && miles !== 0 || isNaN(miles)) { AF.err = t('needMiles'); render(); return; }
    AF.busy = true; AF.err = ''; render();
    if (AF.mode === 'menu' && AF.optId) {
      try {
        const v = await F.api.vehicle(AF.optId);
        fuel = F.fuelFromFE(v); mpg = +v.comb08 || null; baseModel = v.baseModel || model; engineL = v.displ ? +v.displ : null;
        if (v.drive) awd = /4-Wheel|All-Wheel|4WD|AWD/i.test(v.drive);
        const parts = [v.displ && +v.displ > 0 ? (+v.displ).toFixed(1) + 'L' : '', v.cylinders ? v.cylinders + '-cyl' : '', v.trany ? (/auto/i.test(v.trany) ? (lang() === 'es' ? 'automático' : 'automatic') : (lang() === 'es' ? 'manual' : 'manual')) : ''].filter(Boolean);
        engine = parts.join(', ') || engine;
      } catch (e) { /* keep menu text */ }
    }
    const c = { id: F.uid(), year, make, model, baseModel, engine, engineL, fuel, mpg, awd, drive: AF.drive, vin: (AF.vin || '').toUpperCase(), nickname: AF.nickname || '', addedAt: F.todayISO(), readings: [], recalls: { list: [] } };
    F.addReading(c, miles, F.todayISO(), 'setup');
    const res = F.buildSchedule(TABLE, c);
    const rr = await F.refreshRecalls(c, true);
    S.cars.push(c); S.currentCarId = c.id; persist();
    AF.busy = false; AF.result = { c, official: res.official, kind: res.kind, recallsOk: rr.ok };
    render();
  }

  /* ----- service detail ----- */
  views.item = id => {
    const c = car(); if (!c) return views.garage();
    const it = findItem(c, id); if (!it) return views.garage();
    const p = F.plan(c, it);
    const iv = p.iv;
    const parts = []; if (iv.miles) parts.push(t('everyMi', { mi: n0(iv.miles) })); if (iv.months) parts.push(t('everyMo', { n: iv.months }));
    let howOften = t('every', { what: parts.join(t('or')) });
    if (it.firstMiles || it.firstMonths) {
      const f = []; if (it.firstMiles) f.push(t('everyMi', { mi: n0(it.firstMiles) })); if (it.firstMonths) f.push(t('everyMo', { n: it.firstMonths }));
      howOften = t('firstAt', { what: f.join(t('or')), then: parts.join(t('or')) });
    }
    const dueParts = []; if (p.nextMiles != null) dueParts.push(n0(p.nextMiles) + ' mi'); if (p.nextDate) dueParts.push(fdate(p.nextDate));
    const hist = S.log.filter(l => l.carId === c.id && l.itemId === it.id).sort((a, b) => F.parseDate(b.date) - F.parseDate(a.date));
    const manual = c.manualUrl || c.ownerSite;
    let h = top(iname(it), { back: '#/garage' });
    h += `<div class="card"><div class="row">${statusBadge(p.status)}<span class="small" style="font-weight:700">${esc(dueText(p))}</span></div><div class="bar"><i class="b-${p.status}" style="width:${Math.round(p.frac * 100)}%"></i></div>
      ${p.ignored ? `<div class="note">${p.ignored.mode === 'never' ? t('ignoredNever') : t('ignoredUntil', { d: fdate(p.ignored.until) })}</div>` : ''}
      ${p.snoozed ? `<div class="note">${t('SNOOZED', { d: fdate(it.snoozeUntil) })}</div>` : ''}
      <div><div class="small muted">${t('due')}</div><b>${esc(dueParts.join(t('or')))}</b></div>
      <div><div class="small muted">${t('lastDone')}</div>${it.lastMiles != null ? `<b>${n0(it.lastMiles)} mi · ${fdate(it.lastDate)}</b>` : `<span class="small">${t('notRecorded')}</span>`}${it.ignore && it.ignore.mode === 'skip' ? `<div class="small muted">${t('skippedAt', { mi: n0(it.ignore.atMiles || 0) })}</div>` : ''}</div></div>
      <div class="card"><div><div class="small muted">${t('whyMatters')}</div>${esc(lang() === 'es' ? it.why_es || it.why_en || '' : it.why_en || '')}</div>
      <div><div class="small muted">${t('whatAsk')}</div><b>${esc(lang() === 'es' ? it.ask_es || it.ask_en || iname(it) : it.ask_en || iname(it))}</b></div>
      <div><div class="small muted">${t('interval')}</div>${t(it.action === 'replace' ? 'replace' : 'inspect')} · ${esc(howOften)}${p.iv.usedSevere ? `<div class="small muted">${t('severeUsed')}</div>` : ''}${it.severeOnly ? `<div class="small muted">${t('severeOnlyNote')}</div>` : ''}</div>
      <div><div class="small muted">${t('whereFrom')}</div><b>${t(SRC[it.source] || 'srcTypical')}</b>${it.page ? ', ' + t('page', { p: esc(it.page) }) : ''}${it.sourceDate ? ` <span class="small muted">(${t('checked', { d: fdate(it.sourceDate) })})</span>` : ''}${c.sourceTitle && it.source === 'website' ? `<div class="tiny muted">${esc(c.sourceTitle)}</div>` : ''}</div>
      ${manual ? `<a class="btn softb" href="${esc(manual)}" target="_blank" rel="noopener">${I.book(20)} ${t('openManual')}</a>` : ''}</div>
      <button class="btn primary block" data-act="done" data-kind="item" data-id="${esc(it.id)}">${I.check(20)} ${t('markDone')}</button>
      <div class="grid2"><button class="btn outline" data-act="${p.snoozed ? 'unsnooze' : 'snooze'}" data-id="${esc(it.id)}">${p.snoozed ? t('unsnooze') : t('snooze')}</button><button class="btn outline" data-act="edit" data-id="${esc(it.id)}">${t('editInterval')}</button></div>
      ${p.ignored ? `<button class="btn ghost block" data-act="unignore" data-id="${esc(it.id)}">${t('bringBack')}</button>` : `<button class="btn ghost block" data-act="ignore" data-id="${esc(it.id)}">${t('ignore')}</button>`}`;
    if (hist.length) h += `<div class="sect">${t('history')}</div>` + hist.map(logRow).join('');
    return h;
  };
  /* NHTSA sends report dates as day/month/year; show them the way the rest of the app shows dates. */
  const recallDate = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); return m ? fdate(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`) : s; };
  views.recall = id => {
    const c = car(); if (!c) return views.garage();
    const rc = (c.recalls.list || []).find(r => r.id === id); if (!rc) return views.garage();
    let h = top(t('recallTitle'), { back: '#/garage' });
    h += `<div class="card"><div class="row">${statusBadge(rc.fixed ? 'done' : 'recall').replace('DONE', t('doneW'))}<b>${esc(F.recallShort(rc.component))}</b></div>
      <div class="small muted">${t('campaign', { n: esc(rc.id) })}${rc.date ? ' · ' + esc(recallDate(rc.date)) : ''}</div>
      ${rc.fixed ? `<div class="note ok">${t('fixedOn', { d: fdate(rc.fixedDate) })}</div>` : ''}
      ${rc.parkIt && !rc.fixed ? `<div class="note bad"><b>${t('parkIt')}</b></div>` : ''}${rc.ota ? `<div class="note small">${t('otaFix')}</div>` : ''}<div class="note warn small">${t('recallCheckVin')}</div>
      <div><div class="small muted">${t('recallWhat')}</div>${esc(rc.summary)}</div>
      ${rc.consequence ? `<div><div class="small muted">${t('recallRisk')}</div>${esc(rc.consequence)}</div>` : ''}
      ${rc.remedy ? `<div><div class="small muted">${t('recallFix')}</div>${esc(rc.remedy)}</div>` : ''}
      <a class="btn softb" href="https://www.nhtsa.gov/recalls${c.vin ? '?vin=' + encodeURIComponent(c.vin) : ''}" target="_blank" rel="noopener">${t('openNhtsa')}</a></div>
      ${rc.fixed ? '' : `<button class="btn primary block" data-act="done" data-kind="recall" data-id="${esc(rc.id)}">${I.check(20)} ${t('hadFixed')}</button><div class="center small muted">${t('safetyItem')}</div>`}`;
    return h;
  };

  /* ----- alerts ----- */
  views.alerts = () => {
    const list = F.alerts(S);
    let h = top(t('alertsTitle'), { gear: true });
    if (!list.length) h += `<div class="note ok">${t('noAlerts')}</div>`;
    list.forEach(a => {
      if (S.cars.length > 1) h += `<div class="tiny muted" style="margin-bottom:-8px">${esc(F.carName(a.car))}</div>`;
      if (a.car.id !== S.currentCarId) h += `<div data-act="car" data-id="${a.car.id}" data-stay="1">${itemRow(a.car, a)}</div>`;
      else h += itemRow(a.car, a);
    });
    const notifSupported = 'Notification' in window;
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    h += `<div class="sect">${t('reminders')}</div><div class="card">
      <label class="toggle">${t('r2w')}<input type="checkbox" data-tog="weeks2" ${S.reminders.weeks2 ? 'checked' : ''}></label>
      <label class="toggle">${t('r500')}<input type="checkbox" data-tog="miles500" ${S.reminders.miles500 ? 'checked' : ''}></label>
      <label class="toggle">${t('rWeekly')}<input type="checkbox" data-tog="weekly" ${S.reminders.weekly ? 'checked' : ''}></label>
      <label class="toggle">${t('rNotify')}<input type="checkbox" data-tog="notify" ${S.reminders.notify ? 'checked' : ''}></label>
      <div class="small muted">${!notifSupported ? t('notifyUnsupported') + ' ' : ''}${notifSupported && Notification.permission === 'denied' ? t('notifyDenied') + ' ' : ''}${isIOS ? t('notifyNoteIos') : t('notifyNote')}</div>
      <button class="btn softb block" data-act="ics">${I.cal(20)} ${t('calendar')}</button><div class="small muted">${t('calendarHelp')}</div></div>`;
    return h;
  };

  /* ----- full schedule ----- */
  let showEarlier = false;
  views.schedule = () => {
    const c = car(); if (!c) return views.garage();
    const ms = F.milestones(c, new Date(), S.log);
    let h = top(t('schedTitle'), { back: '#/garage' });
    h += `<div class="small muted">${esc(F.carName(c))} · ${esc(c.scheduleLabel || t('srcTypical'))}</div>`;
    const manual = c.manualUrl || c.ownerSite;
    if (manual) h += `<a class="btn softb block" href="${esc(manual)}" target="_blank" rel="noopener">${I.book(20)} ${t('openManual')}</a>`;
    else h += `<a class="btn softb block" href="#/manual">${t('addFromManual')}</a>`;
    const past = ms.list.filter(m => m.miles <= ms.cur && m.items.every(x => x.st !== 'overdue'));
    const hiddenPast = past.slice(0, Math.max(0, past.length - 2));
    if (hiddenPast.length) h += `<button class="btn ghost block" data-act="earlier">${showEarlier ? t('hideEarlier') : t('showEarlier', { n: hiddenPast.length })}</button>`;
    let placedHere = false, nextMarked = false;
    ms.list.forEach(m => {
      if (!showEarlier && hiddenPast.includes(m)) return;
      if (!placedHere && m.miles > ms.cur) { h += `<div class="here">${t('youAreHere', { mi: n0(ms.cur) })}${ms.estimated ? ' (' + t('mileageEstimated').split('·').pop().trim() + ')' : ''}</div>`; placedHere = true; }
      const anyOver = m.items.some(x => x.st === 'overdue' && !x.ignored);
      const allDone = m.items.every(x => x.st === 'done' || x.st === 'before');
      let cls = '', badge = '';
      if (anyOver) { cls = 'overdue'; badge = statusBadge('overdue'); }
      else if (m.miles <= ms.cur && allDone) { cls = 'done'; badge = m.items.some(x => x.st === 'done') ? `<span class="status s-done">${t('doneW')}</span>` : `<span class="tag">${t('beforeTracking')}</span>`; }
      else if (m.miles > ms.cur && !nextMarked) { cls = 'next'; badge = `<span class="status s-later" style="background:var(--accent)">${t('nextW')}</span>`; nextMarked = true; }
      h += `<div class="ms ${cls}"><h3>${t('milestone', { mi: n0(m.miles) })} ${badge}</h3><ul>${m.items.map(x => `<li>${x.st === 'done' ? '✓ ' : x.st === 'overdue' ? '! ' : ''}<a href="#/item/${esc(x.it.id)}" style="${x.ignored ? 'text-decoration:line-through;' : ''}">${esc(iname(x.it))}</a> <span class="tiny muted">· ${t(x.it.action === 'replace' ? 'replace' : 'inspect')} · ${t(SRC[x.it.source] || 'srcTypical')}</span></li>`).join('')}</ul></div>`;
    });
    if (!placedHere) h += `<div class="here">${t('youAreHere', { mi: n0(ms.cur) })}</div>`;
    if (ms.timeOnly.length) {
      h += `<div class="sect">${t('byTime')}</div><div class="card"><ul style="margin:0;padding-left:18px">${ms.timeOnly.map(x => `<li><a href="#/item/${esc(x.it.id)}">${esc(iname(x.it))}</a> · ${t('everyN', { n: x.it.months })} · ${statusBadge(x.p.status)} <span class="tiny muted">${t(SRC[x.it.source] || 'srcTypical')}</span></li>`).join('')}</ul></div>`;
    }
    return h;
  };

  /* ----- update miles ----- */
  let PAD = null;
  views.update = () => {
    const c = car(); if (!c) return views.garage();
    const cm = F.currentMiles(c);
    if (PAD === null || PAD.carId !== c.id) PAD = { carId: c.id, v: String(cm.miles), msg: '', fresh: true };
    let h = top(t('updTitle'), { back: '#/garage' });
    h += `<div class="small muted center">${esc(F.carName(c))}</div>
      <div class="odo" aria-live="polite">${PAD.v ? n0(+PAD.v) : '0'} mi</div>
      <div class="small muted center">${t('estimate', { mi: n0(cm.miles) })} · ${t('lastReading', { mi: n0(cm.reading.miles), ago: ago(cm.daysSince) })}</div>
      ${PAD.msg ? `<div class="note ${PAD.msgCls || ''}">${esc(PAD.msg)}</div>` : ''}
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="pad" data-v="${n}">${n}</button>`).join('')}<button data-act="pad" data-v="C" aria-label="${t('clear')}">C</button><button data-act="pad" data-v="0">0</button><button data-act="pad" data-v="B" aria-label="Backspace">⌫</button></div>
      <button class="btn primary block" data-act="saveMiles">${t('saveMiles')}</button>
      <label class="btn outline block" style="cursor:pointer">${I.camera(20)} ${t('photo')}<input type="file" accept="image/*" capture="environment" data-file="odo" class="sr"></label>`;
    return h;
  };

  /* ----- shop list ----- */
  let SHOP = { q: '', res: null };
  function shopData(c) {
    const { rows, cm } = F.rows(c);
    const act = rows.filter(r => r.kind === 'recall' || !r.p.ignored);
    return { now: act.filter(r => r.status !== 'later'), later: act.filter(r => r.status === 'later' && r.p.nextMiles != null).sort((a, b) => a.p.nextMiles - b.p.nextMiles), cm };
  }
  const shopLine = r => r.kind === 'recall' ? (lang() === 'es' ? 'Retiro de seguridad: ' : 'Safety recall: ') + F.recallShort(r.recall.component) + ' (' + r.id + ')' : iname(r.item) + ' — ' + (lang() === 'es' ? r.item.ask_es || '' : r.item.ask_en || '');
  views.shop = () => {
    const c = car(); if (!c) return views.garage();
    const d = shopData(c);
    let h = top(t('shopTitle'), { back: '#/garage' });
    h += `<div class="small muted">${esc(t('shopFor', { car: F.carName(c), mi: n0(d.cm.miles) }))}</div>`;
    h += `<div class="sect">${t('dueNow')}</div><div class="card">${d.now.length ? `<ul style="margin:0;padding-left:18px">${d.now.map(r => `<li>${statusBadge(r.status)} <b>${esc(r.kind === 'recall' ? F.recallShort(r.recall.component) : iname(r.item))}</b>${r.kind === 'item' ? `<div class="small muted">${esc(lang() === 'es' ? r.item.ask_es || '' : r.item.ask_en || '')}</div>` : ''}</li>`).join('')}</ul>` : t('nothingDue')}</div>`;
    h += `<div class="sect">${t('notYet')}</div><div class="card"><ul style="margin:0;padding-left:18px">${d.later.slice(0, 12).map(r => `<li>${esc(iname(r.item))} <span class="small muted">· ${t('dueAtMi', { mi: n0(r.p.nextMiles) })}</span></li>`).join('')}</ul></div>`;
    h += `<div class="card"><label class="f">${t('shopSuggest')}<input data-in="shop.q" value="${esc(SHOP.q)}" placeholder="${t('shopPh')}"></label><button class="btn softb" data-act="shopCheck">${t('check')}</button>
      ${SHOP.res ? (SHOP.res.it ? `<div class="note ok"><span class="okText">✓</span> ${esc(t('inSched', { item: iname(SHOP.res.it) }))}</div>` : `<div class="note warn">${t('notInSched')}</div>`) : ''}</div>
      <div class="grid2"><button class="btn outline" data-act="shareShop">${I.share(20)} ${t('shareText')}</button><button class="btn primary" data-act="fullShop">${t('fullScreen')}</button></div>`;
    return h;
  };
  function shopText(c) {
    const d = shopData(c);
    return [t('shopFor', { car: F.carName(c), mi: n0(d.cm.miles) }), '', t('dueNow').toUpperCase() + ':', ...(d.now.length ? d.now.map(r => '• ' + shopLine(r)) : ['• ' + t('nothingDue')]), '', t('notYet').toUpperCase() + ':', ...d.later.slice(0, 12).map(r => '• ' + iname(r.item) + ' (' + t('dueAtMi', { mi: n0(r.p.nextMiles) }) + ')'), '', '— Find My Maintenance'].join('\n');
  }

  /* ----- log ----- */
  let LF = null;
  function logRow(l) {
    const c = S.cars.find(x => x.id === l.carId);
    const what = lang() === 'es' ? l.whatEs || l.what : l.what;
    return `<div class="item"><div class="row between"><div><b>${esc(what)}</b><div class="small muted">${fdate(l.date)} · ${n0(l.miles)} mi${l.where ? ' · ' + esc(l.where) : ''}${S.cars.length > 1 && c ? ' · ' + esc(F.carName(c)) : ''}</div>${l.notes ? `<div class="small">${esc(l.notes)}</div>` : ''}</div><div style="text-align:right"><b>${l.cost ? money(l.cost) : ''}</b></div></div>
      <div class="row between">${l.photo ? `<button class="linkbtn" data-act="receipt" data-id="${l.id}">${t('viewReceipt')}</button>` : '<span></span>'}<button class="linkbtn" data-act="delLog" data-id="${l.id}">${t('delete')}</button></div></div>`;
  }
  views.log = () => {
    const c = car();
    let h = top(t('logTitle'), { gear: true });
    if (!c) return h + `<div class="note">${t('needCar')}</div><a class="btn primary block" href="#/add">${t('addCarBtn')}</a>`;
    const cm = F.currentMiles(c);
    if (!LF || LF.carId !== c.id) LF = { carId: c.id, what: '', other: '', date: F.todayISO(), miles: String(cm.miles), cost: '', where: '', notes: '', photo: null, autoMiles: String(cm.miles) };
    else if (LF.miles === LF.autoMiles) LF.miles = LF.autoMiles = String(cm.miles); /* keep the suggested mileage current until the user types their own */
    const y = new Date().getFullYear();
    const mine = S.log.filter(l => l.carId === c.id).sort((a, b) => F.parseDate(b.date) - F.parseDate(a.date) || b.miles - a.miles);
    const spent = mine.filter(l => F.parseDate(l.date).getFullYear() === y).reduce((s, l) => s + (+l.cost || 0), 0);
    h += `<div class="card soft row between"><span>${t('spentYear', { y })}<div class="small muted">${esc(F.carName(c))}</div></span><span class="big">${money(spent)}</span></div>`;
    h += `<div class="sect">${t('addService')}</div><div class="card">
      <label class="f">${t('what')}<select data-ch="lf.what"><option value="">${t('choose')}</option>${(c.items || []).filter(it => F.applies(c, it)).map(it => `<option value="${esc(it.id)}" ${LF.what === it.id ? 'selected' : ''}>${esc(iname(it))}</option>`).join('')}<option value="_fuel" ${LF.what === '_fuel' ? 'selected' : ''}>${t('fillUp')}</option><option value="_other" ${LF.what === '_other' ? 'selected' : ''}>${t('other')}</option></select></label>
      ${LF.what === '_other' ? `<input data-in="lf.other" value="${esc(LF.other)}" placeholder="${t('otherPh')}">` : ''}
      <div class="grid2"><label class="f">${t('date')}<input type="date" data-in="lf.date" value="${esc(LF.date)}"></label><label class="f">${t('miles')}<input type="number" inputmode="numeric" data-in="lf.miles" value="${esc(LF.miles)}"></label></div>
      <div class="grid2"><label class="f">${t('cost')}<input type="number" inputmode="decimal" step="0.01" data-in="lf.cost" value="${esc(LF.cost)}"></label><label class="f">${t('where')}<input data-in="lf.where" value="${esc(LF.where)}"></label></div>
      <label class="f">${t('notes')}<input data-in="lf.notes" value="${esc(LF.notes)}"></label>
      <label class="btn ghost" style="cursor:pointer">${I.camera(20)} ${LF.photo ? '✓ ' : ''}${t('receipt')}<input type="file" accept="image/*" data-file="receipt" class="sr"></label>
      <button class="btn primary block" data-act="saveLog">${t('save')}</button></div>`;
    h += `<div class="sect">${t('history')}</div>` + (mine.length ? mine.map(logRow).join('') : `<div class="note">${t('noLog')}</div>`);
    return h;
  };

  /* ----- settings ----- */
  views.settings = () => {
    const c = car();
    let h = top(t('settings'), { back: '#/garage' });
    h += `<div class="card"><b>${t('language')}</b><div class="grid2"><button class="btn ${lang() === 'en' ? 'primary' : 'ghost'}" data-act="lang" data-v="en">English</button><button class="btn ${lang() === 'es' ? 'primary' : 'ghost'}" data-act="lang" data-v="es">Español</button></div>
      <b>${t('theme')}</b><div class="row wrap">${['light', 'dark', 'system'].map(v => `<button class="btn ${S.theme === v ? 'primary' : 'ghost'}" style="flex:1" data-act="theme" data-v="${v}">${t(v)}</button>`).join('')}</div>
      <b>${t('colors')}</b><div class="swatches">${SCHEMES.map(s => `<button class="swatch" data-act="scheme" data-v="${s[0]}" aria-pressed="${(S.scheme || 'graphite') === s[0]}"><span class="dots"><i style="background:${s[3]}"></i><i style="background:${s[4]}"></i><i style="background:${s[5]}"></i><i style="background:${s[6]}"></i></span>${lang() === 'es' ? s[2] : s[1]}</button>`).join('')}</div>
      <button class="btn softb block" data-act="install">${I.phone(20)} ${t('install')}</button></div>`;
    if (c) {
      h += `<div class="sect">${t('carSettings')}: ${esc(F.carName(c))}</div><div class="card">
        <label class="f">${t('nickname')}<input data-in="car.nickname" value="${esc(c.nickname || '')}" placeholder="${esc([c.year, c.make, c.baseModel || c.model].join(' '))}"></label>
        <div class="f" style="font-weight:700">${t('drivingStyle')}</div>
        <div class="seg"><button data-act="carDrive" data-v="normal" aria-pressed="${c.drive === 'normal'}"><b>${t('normal')}</b><span>${t('normalHelp')}</span></button><button data-act="carDrive" data-v="severe" aria-pressed="${c.drive === 'severe'}"><b>${t('severe')}</b><span>${t('severeHelp')}</span></button></div>
        <a class="btn softb block" href="#/manual">${I.book(20)} ${t('addFromManual')}</a>
        <button class="btn danger block" data-act="removeCar">${t('removeCar')}</button></div>`;
    }
    const lb = S.lastBackup ? F.daysBetween(S.lastBackup, new Date()) : null;
    h += `<div class="sect">${t('backup')}</div><div class="card"><div class="small">${t('backupHelp')}</div><div class="small muted">${lb == null ? t('neverBackup') : t('lastBackup', { ago: ago(lb) })}</div>
      <button class="btn primary block" data-act="export">${I.down(20)} ${t('exportB')}</button>
      <label class="btn outline block" style="cursor:pointer">${t('importB')}<input type="file" accept="application/json,.json" data-file="import" class="sr"></label>
      <div class="small muted">${t('storageNote')}</div></div>
      <div class="card"><b>${t('obdTitle')}</b><div class="small">${t('obdText')}</div></div>
      <div class="card"><b>${t('aboutData')}</b><div class="small">${t('aboutText')}</div></div>
      <button class="btn danger block" data-act="eraseAll">${t('eraseAll')}</button>
      <div class="center tiny muted">Find My Maintenance · v1.0</div>`;
    return h;
  };

  /* ----- add from my manual ----- */
  let MF = { text: '', rows: null, url: '', msg: '', busy: false, done: null, adv: false };
  views.manual = () => {
    const c = car();
    let h = top(t('manTitle'), { back: '#/settings' });
    if (!c) return h + `<div class="note">${t('needCar')}</div>`;
    h += `<div class="small">${t('autoHelp')}</div><div class="card">
      <label class="btn primary block" style="cursor:pointer">${t('pickPdf')}<input type="file" accept="application/pdf" data-file="pdf" class="sr" ${MF.busy ? 'disabled' : ''}></label>
      <label class="btn softb block" style="cursor:pointer">${t('pickPhotos')}<input type="file" accept="image/*" multiple data-file="manphotos" class="sr" ${MF.busy ? 'disabled' : ''}></label>
      <div class="tiny muted">${t('autoPrivacy')}</div>
      ${MF.msg ? `<div class="note">${esc(MF.msg)}</div>` : ''}</div>`;
    if (MF.done) {
      const d = MF.done;
      h += d.changed.length || d.added.length
        ? `<div class="note ok">${esc(t('autoDone', { n: d.changed.length, m: d.added.length }))}<div class="tiny">${esc(d.changed.concat(d.added).join(', '))}</div></div><a class="btn primary block" href="#/schedule">${t('fullSchedule')}</a>`
        : `<div class="note warn">${t('noneFound')}</div>`;
    }
    h += `<button class="btn ghost block" data-act="mfAdv">${t(MF.adv ? 'hideDetails' : 'showDetails')}</button>`;
    if (!MF.adv) return h;
    h += `<div class="card"><textarea data-in="mf.text" placeholder="${t('pastePh')}">${esc(MF.text)}</textarea>
      <button class="btn primary block" data-act="parse">${t('findItems')}</button></div>`;
    if (MF.rows) {
      if (!MF.rows.length) h += `<div class="note warn">${t('noneFound')}</div>`;
      else {
        h += `<div class="note">${t('rowsFound', { n: MF.rows.length })}</div><div class="card" style="overflow-x:auto"><table class="mt"><thead><tr><th>${t('colUse')}</th><th>${t('colName')}</th><th>${t('colMiles')}</th><th>${t('colMonths')}</th><th>${t('colAction')}</th></tr></thead><tbody>
          ${MF.rows.map((r, i) => `<tr><td><input type="checkbox" data-mr="${i}.use" ${r.use ? 'checked' : ''} aria-label="${t('colUse')}"></td><td><input type="text" data-mr="${i}.name" value="${esc(r.name)}" style="min-width:140px"></td><td><input type="number" data-mr="${i}.miles" value="${r.miles || ''}" style="width:90px"></td><td><input type="number" data-mr="${i}.months" value="${r.months || ''}" style="width:64px"></td><td><select data-mr="${i}.action"><option value="replace" ${r.action === 'replace' ? 'selected' : ''}>${t('replace')}</option><option value="inspect" ${r.action === 'inspect' ? 'selected' : ''}>${t('inspect')}</option></select></td></tr>`).join('')}
          </tbody></table></div>
          <label class="f">${t('manualUrl')}<input type="url" data-in="mf.url" value="${esc(MF.url)}" placeholder="https://"></label>
          <button class="btn primary block" data-act="saveManual">${esc(t('saveSched', { car: F.carName(c) }))}</button>`;
      }
    }
    return h;
  };

  /* ---------- modals ---------- */
  function modal(html, opts = {}) {
    $modal.innerHTML = `<div class="overlay" ${opts.locked ? '' : 'data-act="closeModal" data-self="1"'}><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
    const f = $modal.querySelector('input,button'); if (f && !opts.noFocus) setTimeout(() => f.focus(), 50);
  }
  const closeModal = () => { $modal.innerHTML = ''; };
  const mhead = (title, x = true) => `<div class="mhead"><h2>${esc(title)}</h2>${x ? `<button class="iconbtn" data-act="closeModal" aria-label="${t('close')}">${I.x()}</button>` : ''}</div>`;

  /* First visit, in this order: 1. language, 2. light or dark, 3. put the app on your phone */
  function nextFirstVisitStep() {
    if (!S.lang) langModal();
    else if (!S.themeChosen) themeModal();
    else if (!S.installSeen && !isStandalone()) installModal();
  }
  function themeModal() {
    const opt = (v, emo, label, help) => `<button class="choice" data-act="pickTheme" data-v="${v}" style="flex-direction:row;align-items:center;gap:14px"><span style="font-size:30px">${emo}</span><span style="display:flex;flex-direction:column"><b>${label}</b>${help ? `<span>${help}</span>` : ''}</span></button>`;
    modal(`<h2 class="center">${t('themeTitle')}</h2>${opt('light', '☀️', t('light'), '')}${opt('dark', '🌙', t('dark'), '')}${opt('system', '🔄', t('system'), t('systemHelp'))}`, { locked: true, noFocus: true });
  }
  function langModal() {
    modal(`<h2 class="center">Choose your language<br><span class="muted">Elige tu idioma</span></h2><div class="bigchoice"><button data-act="pickLang" data-v="en"><span class="emo">Aa</span>English</button><button data-act="pickLang" data-v="es"><span class="emo">Ññ</span>Español</button></div>`, { locked: true });
  }
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isPhone = () => /iPhone|iPod|Android.*Mobile|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let INST = null;
  function installModal() {
    if (!INST) INST = { tab: isPhone() ? 'phone' : 'computer', os: /Android/.test(navigator.userAgent) ? 'android' : 'ios' };
    const step = (n, pic, text) => `<li><span class="num">${n}</span><span class="pic">${pic}</span><span>${text}</span></li>`;
    let body = '';
    if (INST.tab === 'phone') {
      body = `<div class="tabsw"><button data-act="instOs" data-v="ios" aria-pressed="${INST.os === 'ios'}">${t('iphone')}</button><button data-act="instOs" data-v="android" aria-pressed="${INST.os === 'android'}">${t('android')}</button></div><ol class="steps">` +
        (INST.os === 'ios' ? step(1, I.share(24), t('iosStep1')) + step(2, I.addSq(24), t('iosStep2')) + step(3, `<b style="color:var(--accent)">${lang() === 'es' ? 'Agregar' : 'Add'}</b>`, t('iosStep3'))
          : step(1, I.dots(24), t('andStep1')) + step(2, I.addSq(24), t('andStep2')) + step(3, I.down(24), t('andStep3'))) + '</ol>';
    } else {
      const safari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(navigator.userAgent);
      body = safari ? `<ol class="steps">${step(1, I.share(24), t('macStep1'))}${step(2, `<b style="color:var(--accent)">${lang() === 'es' ? 'Agregar' : 'Add'}</b>`, t('macStep2'))}</ol>`
        : `<ol class="steps">${step(1, I.install(24), t('pcStep1'))}${step(2, `<b style="color:var(--accent)">${lang() === 'es' ? 'Instalar' : 'Install'}</b>`, t('pcStep2'))}</ol>`;
    }
    // Chrome / Edge (computer and Android) can install with one click once the browser allows it
    if (deferredInstall && !(INST.tab === 'phone' && INST.os === 'ios')) body = `<button class="btn primary block" data-act="installNow">${I.down(20)} ${t('installNow')}</button><div class="small muted center">${t('orSteps')}</div>` + body;
    modal(`${mhead(t('instTitle'))}<div class="bigchoice"><button data-act="instTab" data-v="phone" aria-pressed="${INST.tab === 'phone'}"><span class="emo">📱</span>${t('instPhone')}</button><button data-act="instTab" data-v="computer" aria-pressed="${INST.tab === 'computer'}"><span class="emo">💻</span>${t('instComputer')}</button></div>${body}<button class="btn ghost block" data-act="closeModal">${t('notNow')}</button>`, { noFocus: true });
  }
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferredInstall = e;
    // the browser is often ready only after the install window is already open: redraw it, and the page, with the button
    if (document.querySelector('#modal [data-act="instTab"]')) installModal();
    if (TABLE) render();
  });
  window.addEventListener('appinstalled', () => { deferredInstall = null; S.installSeen = true; persist(); if (TABLE) render(); });

  function doneModal(kind, id) {
    const c = car();
    const cm = F.currentMiles(c);
    if (kind === 'recall') {
      modal(`${mhead(t('hadFixed'))}<label class="f">${t('date')}<input type="date" id="dDate" value="${F.todayISO()}"></label><button class="btn primary block" data-act="saveDone" data-kind="recall" data-id="${esc(id)}">${t('saveDone')}</button><button class="btn ghost block" data-act="closeModal">${t('cancel')}</button>`);
      return;
    }
    const it = findItem(c, id);
    modal(`${mhead(t('doneTitle') + ': ' + iname(it))}
      <div class="grid2"><label class="f">${t('date')}<input type="date" id="dDate" value="${F.todayISO()}"></label><label class="f">${t('miles')}<input type="number" inputmode="numeric" id="dMiles" value="${cm.miles}"></label></div>
      <div class="grid2"><label class="f">${t('cost')}<input type="number" inputmode="decimal" step="0.01" id="dCost"></label><label class="f">${t('where')}<input id="dWhere"></label></div>
      <button class="btn primary block" data-act="saveDone" data-kind="item" data-id="${esc(id)}">${I.check(20)} ${t('saveDone')}</button><button class="btn ghost block" data-act="closeModal">${t('cancel')}</button>`, { noFocus: true });
  }
  function ignoreModal(id) {
    const it = findItem(car(), id);
    modal(`${mhead(t('ignoreTitle', { item: iname(it) }))}
      <button class="choice" data-act="ign" data-v="skip" data-id="${esc(id)}"><b>${t('skipOnce')}</b><span>${t('skipOnceHelp')}</span></button>
      <button class="choice" data-act="ign" data-v="months" data-id="${esc(id)}"><b>${t('ign3')}</b></button>
      <button class="choice" data-act="ign" data-v="never" data-id="${esc(id)}"><b>${t('never')}</b><span>${t('neverHelp')}</span></button>
      <button class="btn ghost block" data-act="closeModal">${t('cancel')}</button>`, { noFocus: true });
  }
  function editModal(id) {
    const it = findItem(car(), id);
    const c = car(); const iv = F.intervals(c, it);
    modal(`${mhead(t('editTitle') + ': ' + iname(it))}
      <label class="f">${t('everyMiles')}<input type="number" inputmode="numeric" id="eMiles" value="${iv.miles || ''}"></label>
      <label class="f">${t('everyMonths')}<input type="number" inputmode="numeric" id="eMonths" value="${iv.months || ''}"></label>
      <button class="btn primary block" data-act="saveEdit" data-id="${esc(id)}">${t('save')}</button>
      ${it.source === 'edited' ? `<button class="btn ghost block" data-act="resetEdit" data-id="${esc(id)}">${t('resetOfficial')}</button>` : ''}
      <button class="btn ghost block" data-act="closeModal">${t('cancel')}</button>`);
  }

  /* ---------- actions ---------- */
  const A = {};
  A.lang = el => { S.lang = el.dataset.v; persist(); document.documentElement.lang = S.lang; render(); };
  A.pickLang = el => { S.lang = el.dataset.v; persist(); document.documentElement.lang = S.lang; closeModal(); render(); nextFirstVisitStep(); };
  A.pickTheme = el => { S.theme = el.dataset.v; S.themeChosen = true; persist(); applyTheme(); closeModal(); render(); nextFirstVisitStep(); };
  A.closeModal = (el, e) => { if (el.dataset.self && e.target !== el) return; closeModal(); if (!S.installSeen) { S.installSeen = true; persist(); } };
  A.install = () => installModal();
  A.instTab = el => { INST.tab = el.dataset.v; installModal(); };
  A.instOs = el => { INST.os = el.dataset.v; installModal(); };
  A.installNow = async () => { if (!deferredInstall) return installModal(); deferredInstall.prompt(); const r = await deferredInstall.userChoice; deferredInstall = null; closeModal(); S.installSeen = true; persist(); render(); if (r.outcome === 'accepted') toast(t('installed')); };
  A.theme = el => { S.theme = el.dataset.v; persist(); applyTheme(); render(); };
  A.scheme = el => { S.scheme = el.dataset.v; persist(); applyTheme(); render(); };
  A.example = async () => {
    const { car: c, log } = F.exampleCar(TABLE);
    const rr = await F.refreshRecalls(c, true);
    if (!rr.ok && F.DEMO) c.recalls.list = [{ id: '23V432000', component: 'WHEELS:LUGS/NUTS/BOLTS/STUDS', summary: 'Toyota is recalling certain 2023 Camry vehicles. The lug nuts that attach the wheels may be loose, which can result in wheel detachment. (Saved copy for the demo.)', consequence: 'A wheel that comes off while driving can cause a crash.', remedy: 'Dealers will inspect and tighten the lug nuts, free of charge.', date: '', parkIt: true, ota: false, fixed: false }];
    S.cars.push(c); S.log.push(...log); S.currentCarId = c.id; persist(); location.hash = '#/garage'; render();
  };
  A.car = el => { S.currentCarId = el.dataset.id; persist(); if (!el.dataset.stay) render(); };
  A.toggleIgnored = () => { showIgnored = !showIgnored; render(); };
  A.earlier = () => { showEarlier = !showEarlier; render(); };
  A.done = el => {
    const wrap = el.closest('[data-act="car"]'); if (wrap) S.currentCarId = wrap.dataset.id;
    doneModal(el.dataset.kind, el.dataset.id);
  };
  A.saveDone = el => {
    const c = car(); const snap = snapshot();
    const date = document.getElementById('dDate').value || F.todayISO();
    if (el.dataset.kind === 'recall') {
      const rc = c.recalls.list.find(r => r.id === el.dataset.id); rc.fixed = true; rc.fixedDate = date;
      S.log.push({ id: F.uid(), carId: c.id, itemId: 'recall:' + rc.id, what: 'Safety recall fixed: ' + F.recallShort(rc.component), whatEs: 'Retiro de seguridad reparado: ' + F.recallShort(rc.component), date, miles: F.currentMiles(c).miles, cost: 0, where: '' });
    } else {
      const it = findItem(c, el.dataset.id);
      const miles = parseInt(document.getElementById('dMiles').value, 10) || F.currentMiles(c).miles;
      const cost = parseFloat(document.getElementById('dCost').value) || null;
      F.markDone(S, c, it, { date, miles, cost, where: document.getElementById('dWhere').value.trim() });
    }
    persist(); closeModal(); render(); toast(t('savedUndo'), snap);
  };
  A.undo = () => { if ($toast._undo) { restore($toast._undo); $toast.innerHTML = ''; } };
  A.ignore = el => { const wrap = el.closest('[data-act="car"]'); if (wrap) S.currentCarId = wrap.dataset.id; ignoreModal(el.dataset.id); };
  A.ign = el => {
    const c = car(); const it = findItem(c, el.dataset.id); const snap = snapshot();
    const p = F.plan(c, it);
    if (el.dataset.v === 'skip') it.ignore = { mode: 'skip', atMiles: p.nextMiles != null ? Math.max(p.nextMiles, p.cur) : null, atDate: F.isoDate(p.nextDate && p.nextDate > new Date() ? p.nextDate : new Date()) };
    if (el.dataset.v === 'months') it.ignore = { mode: 'months', until: F.isoDate(F.addMonths(new Date(), 3)) };
    if (el.dataset.v === 'never') it.ignore = { mode: 'never' };
    persist(); closeModal(); render(); toast(el.dataset.v === 'skip' ? t('skipped') : t('savedUndo'), snap);
  };
  A.unignore = el => { const it = findItem(car(), el.dataset.id); delete it.ignore; persist(); render(); };
  A.snooze = el => { const it = findItem(car(), el.dataset.id); const snap = snapshot(); it.snoozeUntil = F.isoDate(new Date(Date.now() + 7 * F.DAY)); persist(); render(); toast(t('snoozed'), snap); };
  A.unsnooze = el => { const it = findItem(car(), el.dataset.id); delete it.snoozeUntil; persist(); render(); };
  A.edit = el => editModal(el.dataset.id);
  A.saveEdit = el => {
    const c = car(); const it = findItem(c, el.dataset.id);
    const mi = parseInt(document.getElementById('eMiles').value, 10) || null, mo = parseInt(document.getElementById('eMonths').value, 10) || null;
    if (!mi && !mo) return;
    if (!it.origSource) it.origSource = it.source;
    it.miles = mi; it.months = mo; it.severeMiles = null; it.severeMonths = null; it.firstMiles = null; it.firstMonths = null; it.source = 'edited'; it.sourceDate = F.todayISO();
    persist(); closeModal(); render(); toast(t('editSaved'));
  };
  A.resetEdit = el => {
    const it = findItem(car(), el.dataset.id);
    const fresh = { year: car().year, make: car().make, model: car().model, baseModel: car().baseModel, fuel: car().fuel, engineL: car().engineL, addedAt: car().addedAt };
    F.buildSchedule(TABLE, fresh);
    const orig = (fresh.items || []).find(x => x.id === it.id);
    if (orig && (car().scheduleKey === fresh.scheduleKey)) ['miles', 'months', 'severeMiles', 'severeMonths', 'firstMiles', 'firstMonths', 'source', 'sourceDate'].forEach(k => { it[k] = orig[k] != null ? orig[k] : null; });
    else { Object.assign(it, { miles: it.orig.miles, months: it.orig.months, severeMiles: it.orig.severeMiles, severeMonths: it.orig.severeMonths, source: it.origSource || 'typical' }); }
    delete it.origSource; persist(); closeModal(); render();
  };
  A.afMode = el => { if (el.dataset.v === 'menu' && AF.feDown) { AF.mode = 'type'; AF.make = AF.manual.make; return toNh(); } AF.mode = el.dataset.v; AF.err = ''; render(); };
  A.afDrive = el => { AF.drive = el.dataset.v; render(); };
  A.vin = () => lookupVin();
  A.build = () => buildCar();
  A.afDone = () => { resetAF(); };
  A.pad = el => {
    const v = el.dataset.v;
    if (PAD.fresh && /\d/.test(v)) { PAD.v = ''; PAD.fresh = false; }
    if (v === 'C') PAD.v = ''; else if (v === 'B') PAD.v = PAD.v.slice(0, -1); else if (PAD.v.length < 7) PAD.v = (PAD.v + v).replace(/^0+(?=\d)/, '');
    PAD.fresh = false; PAD.msg = ''; render();
  };
  A.saveMiles = () => {
    const c = car(); const v = parseInt(PAD.v, 10);
    if (isNaN(v)) return;
    const last = F.lastReading(c);
    if (v < last.miles && !confirm(t('tooLow', { mi: n0(last.miles) }))) return;
    const snap = snapshot();
    F.addReading(c, v, F.todayISO(), PAD.src || 'manual'); PAD = null; persist(); location.hash = '#/garage'; toast(t('milesSaved'), snap);
  };
  A.shopCheck = () => { const c = car(); SHOP.res = SHOP.q.trim() ? { it: F.matchSuggestion(c, SHOP.q) } : null; render(); };
  A.shareShop = async () => {
    const text = shopText(car());
    if (navigator.share) { try { await navigator.share({ text, title: t('shopTitle') }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch (e) { prompt('', text); }
  };
  A.fullShop = () => {
    const c = car(); const d = shopData(c);
    $modal.innerHTML = `<div class="fullscreen" role="dialog" aria-modal="true"><div class="row between"><b>${esc(t('shopFor', { car: F.carName(c), mi: n0(d.cm.miles) }))}</b><button class="iconbtn" data-act="closeModal" aria-label="${t('close')}">${I.x()}</button></div>
      <h2>${t('dueNow')}</h2><ul>${d.now.length ? d.now.map(r => `<li><b>${esc(shopLine(r))}</b></li>`).join('') : `<li>${t('nothingDue')}</li>`}</ul>
      <h2>${t('notYet')}</h2><ul>${d.later.slice(0, 12).map(r => `<li>${esc(iname(r.item))} (${t('dueAtMi', { mi: n0(r.p.nextMiles) })})</li>`).join('')}</ul></div>`;
  };
  A.saveLog = () => {
    const c = car(); if (!LF.what) { toast(t('what') + '?'); return; }
    const miles = parseInt(LF.miles, 10) || F.currentMiles(c).miles; const date = LF.date || F.todayISO(); const cost = parseFloat(LF.cost) || null;
    const snap = snapshot();
    if (LF.what === '_fuel' || LF.what === '_other') {
      const what = LF.what === '_fuel' ? I18N.en.fillUp : (LF.other.trim() || I18N.en.other);
      S.log.push({ id: F.uid(), carId: c.id, itemId: LF.what === '_fuel' ? 'fuel' : null, what, whatEs: LF.what === '_fuel' ? I18N.es.fillUp : what, date, miles, cost, where: LF.where, notes: LF.notes, photo: LF.photo });
      const lr = F.lastReading(c); if (miles > lr.miles) F.addReading(c, miles, date, LF.what === '_fuel' ? 'fuel' : 'service');
    } else {
      F.markDone(S, c, findItem(c, LF.what), { date, miles, cost, where: LF.where, notes: LF.notes });
      if (LF.photo) S.log[S.log.length - 1].photo = LF.photo;
    }
    LF = null; persist(); render(); toast(t('logSaved'), snap);
  };
  A.delLog = el => { if (!confirm(t('deleteEntry'))) return; const snap = snapshot(); S.log = S.log.filter(l => l.id !== el.dataset.id); persist(); render(); toast(t('savedUndo'), snap); };
  A.receipt = el => { const l = S.log.find(x => x.id === el.dataset.id); modal(`${mhead(t('viewReceipt'))}<img class="receipt" src="${l.photo}" alt="${t('viewReceipt')}">`); };
  A.carDrive = el => { const c = car(); c.drive = el.dataset.v; persist(); render(); };
  A.removeCar = () => { const c = car(); if (!confirm(t('removeConfirm', { car: F.carName(c) }))) return; S.cars = S.cars.filter(x => x.id !== c.id); S.log = S.log.filter(l => l.carId !== c.id); S.currentCarId = S.cars[0] ? S.cars[0].id : null; persist(); location.hash = '#/garage'; };
  A.eraseAll = () => { if (!confirm(t('eraseConfirm'))) return; const keep = { lang: S.lang, installSeen: true, theme: S.theme, themeChosen: true }; localStorage.clear(); restore(JSON.stringify(Object.assign(F.load(), keep))); location.hash = '#/garage'; };
  A.export = async () => {
    const name = 'find-my-maintenance-backup-' + F.todayISO() + '.json';
    const blob = new Blob([JSON.stringify(Object.assign({ app: 'find-my-maintenance' }, S), null, 1)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    let ok = false;
    if (navigator.canShare && navigator.canShare({ files: [file] }) && isPhone()) { try { await navigator.share({ files: [file], title: name }); ok = true; } catch (e) { if (e.name === 'AbortError') return; } }
    if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
    S.lastBackup = new Date().toISOString(); persist(); render();
  };
  A.ics = () => {
    const blob = new Blob([F.ics(S, lang(), t)], { type: 'text/calendar' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'find-my-maintenance-reminders.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  A.parse = () => { MF.rows = F.parseManual(MF.text || ''); render(); };
  A.mfAdv = () => { MF.adv = !MF.adv; render(); };
  /* read text from the manual, then apply it automatically; Undo puts the old schedule back */
  function autoApply(text) {
    const c = car(); const snap = snapshot();
    MF.text = text; MF.rows = F.parseManual(text);
    MF.done = F.applyManual(c, MF.rows, MF.url);
    MF.busy = false; MF.msg = '';
    if (MF.done.changed.length || MF.done.added.length) { persist(); toast(t('schedSaved'), snap); }
    render();
  }
  A.saveManual = () => {
    const c = car(); const rows = MF.rows.filter(r => r.use && r.name.trim() && (r.miles || r.months));
    if (!rows.length) return;
    const snap = snapshot();
    const today = F.todayISO();
    const items = rows.map((r, i) => {
      const id = 'm' + i + '-' + r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24);
      const prev = (c.items || []).find(x => x.en.toLowerCase() === r.name.toLowerCase()) || F.matchSuggestion(c, r.name);
      const x = { id, en: r.name.trim(), es: r.name.trim(), action: r.action, miles: +r.miles || null, months: +r.months || null, firstMiles: r.firstMiles || null, firstMonths: r.firstMonths || null, source: 'manual', sourceUrl: MF.url || '', sourceDate: today, why_en: prev ? prev.why_en : '', why_es: prev ? prev.why_es : '', ask_en: r.name.trim(), ask_es: r.name.trim() };
      x.orig = { miles: x.miles, months: x.months };
      if (prev && prev.lastMiles != null) { x.lastMiles = prev.lastMiles; x.lastDate = prev.lastDate; }
      return x;
    });
    c.items = items; c.scheduleKey = 'manual'; c.scheduleLabel = t('srcManual'); c.manualUrl = MF.url || c.manualUrl || ''; c.sourceTitle = '';
    MF = { text: '', rows: null, url: '', msg: '' };
    persist(); location.hash = '#/schedule'; toast(t('schedSaved'), snap);
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = A[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'A' && el.dataset.act !== 'afDone') e.preventDefault();
    fn(el, e);
  });
  // nested: clicks inside an alert row of another car switch car first, then run the inner action
  document.addEventListener('click', e => {
    const inner = e.target.closest('[data-act]'); const outer = inner && inner.parentElement && inner.parentElement.closest('[data-act="car"]');
    if (outer && inner !== outer) S.currentCarId = outer.dataset.id;
  }, true);

  /* text inputs: update state without re-rendering (keeps the keyboard open) */
  function setPath(path, val) {
    const [root, ...rest] = path.split('.');
    let o = { af: AF, lf: LF, mf: MF, shop: SHOP, car: car() }[root];
    for (let i = 0; i < rest.length - 1; i++) o = o[rest[i]];
    o[rest[rest.length - 1]] = val;
  }
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.in) { setPath(el.dataset.in, el.value); if (el.dataset.in === 'car.nickname') persist(); }
    if (el.dataset.mr) { const [i, k] = el.dataset.mr.split('.'); MF.rows[+i][k] = el.type === 'checkbox' ? el.checked : el.value; }
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.ch) {
      const path = el.dataset.ch;
      if (path.startsWith('af.') && ['af.year', 'af.make', 'af.model', 'af.optId'].includes(path) && (AF.mode === 'menu' || AF.mode === 'nh')) { afChange(path.slice(3), el.value); return; }
      setPath(path, el.value); render(); return;
    }
    if (el.dataset.mr) { const [i, k] = el.dataset.mr.split('.'); MF.rows[+i][k] = el.type === 'checkbox' ? el.checked : el.value; return; }
    if (el.dataset.tog) {
      const k = el.dataset.tog;
      if (k === 'notify' && el.checked) {
        if (!('Notification' in window)) { el.checked = false; toast(t('notifyUnsupported')); return; }
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') { el.checked = false; toast(t('notifyDenied')); render(); return; }
      }
      S.reminders[k] = el.checked; persist(); render(); return;
    }
    if (el.dataset.file && el.files && el.files[0]) {
      const f = el.files[0]; el.value = '';
      if (el.dataset.file === 'odo') readOdometer(f);
      if (el.dataset.file === 'receipt') { LF.photo = await shrinkImage(f, 900, 0.6); render(); }
      if (el.dataset.file === 'import') importBackup(f);
      if (el.dataset.file === 'pdf') readPdf(f);
    }
    if (el.dataset.file === 'manphotos' && el.files && el.files.length) { const fs = [...el.files]; el.value = ''; readManualPhotos(fs); }
  });

  /* ---------- photos, OCR, PDF, backup ---------- */
  function loadImg(file) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
  async function shrinkImage(file, max, q) {
    const img = await loadImg(file); const s = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', q);
  }
  function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function readOdometer(file) {
    const c = car(); const cm = F.currentMiles(c);
    PAD.msg = t('reading'); PAD.msgCls = ''; render();
    try {
      if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
      const img = await loadImg(file); const s = Math.min(1, 1600 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s;
      const g = cv.getContext('2d'); g.filter = 'grayscale(1) contrast(1.6)'; g.drawImage(img, 0, 0, cv.width, cv.height);
      const worker = await Tesseract.createWorker('eng');
      await worker.setParameters({ tessedit_char_whitelist: '0123456789,. ' });
      const { data } = await worker.recognize(cv); await worker.terminate();
      const nums = (data.text.match(/\d[\d,. ]{2,9}\d/g) || []).map(s => parseInt(s.replace(/\D/g, ''), 10)).filter(n => n >= 100 && n < 2000000);
      const last = F.lastReading(c).miles;
      const ok = nums.filter(n => n >= last - 50);
      const pick = (ok.length ? ok : nums).sort((a, b) => Math.abs(a - cm.miles) - Math.abs(b - cm.miles))[0];
      if (!pick) throw new Error('none');
      PAD.v = String(pick); PAD.fresh = false; PAD.src = 'photo'; PAD.msg = t('readGot', { mi: n0(pick) }); PAD.msgCls = 'ok';
    } catch (e) { PAD.msg = navigator.onLine ? t('readFail') : t('ocrOffline') + ' ' + t('readFail'); PAD.msgCls = 'warn'; }
    render();
  }
  async function readPdf(file) {
    MF.msg = t('pdfReading'); MF.busy = true; MF.done = null; render();
    try {
      const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      let out = '';
      for (let i = 1; i <= doc.numPages; i++) {
        const tc = await (await doc.getPage(i)).getTextContent(); let y = null, line = '';
        tc.items.forEach(it => { const yy = Math.round(it.transform[5]); if (y !== null && Math.abs(yy - y) > 3) { out += line + '\n'; line = ''; } line += it.str + ' '; y = yy; });
        out += line + '\n';
      }
      autoApply(out); return;
    } catch (e) { MF.msg = t('pdfFail'); MF.busy = false; }
    render();
  }
  /* photos of the schedule pages: free on-device text reading (Tesseract), then the same automatic step */
  async function readManualPhotos(files) {
    MF.busy = true; MF.done = null; render();
    try {
      if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
      const worker = await Tesseract.createWorker('eng');
      let out = '';
      for (let i = 0; i < files.length; i++) {
        MF.msg = t('photoReading', { i: i + 1, n: files.length }); render();
        const img = await loadImg(files[i]); const s = Math.min(1, 2200 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s;
        const g = cv.getContext('2d'); g.filter = 'grayscale(1) contrast(1.4)'; g.drawImage(img, 0, 0, cv.width, cv.height);
        out += (await worker.recognize(cv)).data.text + '\n';
      }
      await worker.terminate();
      autoApply(out); return;
    } catch (e) { MF.msg = navigator.onLine ? t('photoFail') : t('ocrOffline'); MF.busy = false; }
    render();
  }
  async function importBackup(file) {
    try {
      const o = JSON.parse(await file.text());
      if (!o || o.app !== 'find-my-maintenance' || !Array.isArray(o.cars)) throw new Error('bad');
      if (!confirm(t('importConfirm'))) return;
      delete o.app; restore(JSON.stringify(Object.assign(F.load(), o))); toast(t('importOk'));
    } catch (e) { toast(t('importBad')); }
  }

  /* ---------- notifications (only while the app is open; no server) ---------- */
  async function maybeNotify() {
    if (!S.reminders.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    if (S.lastNotified === F.todayISO()) return;
    const list = F.alerts(S).filter(a => a.status === 'recall' || a.status === 'overdue' || a.status === 'soon');
    const stale = S.reminders.weekly && S.cars.some(c => F.currentMiles(c).daysSince >= 7);
    if (!list.length && !stale) return;
    const body = list.slice(0, 4).map(a => a.kind === 'recall' ? F.recallShort(a.recall.component) : iname(a.item)).join(', ') + (stale ? (list.length ? ' · ' : '') + t('updateMiles') : '');
    try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(list.length ? t('notifTitle', { n: list.length }) : t('appName'), { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'fmm-daily' }); S.lastNotified = F.todayISO(); persist(); } catch (e) {}
  }

  /* ---------- router ---------- */
  function render() {
    applyTheme();
    document.documentElement.lang = lang();
    const [_, view, arg] = (location.hash || '#/garage').split('/');
    const v = views[view] ? view : 'garage';
    const y = window.scrollY;
    $app.innerHTML = views[v](arg && decodeURIComponent(arg));
    const tabFor = { garage: 'garage', item: 'garage', recall: 'garage', schedule: 'garage', update: 'garage', shop: 'garage', settings: 'garage', manual: 'garage', log: 'log', alerts: 'alerts', add: 'add' }[v];
    $nav.innerHTML = tabs(tabFor);
    if (render.last === location.hash) window.scrollTo(0, y); else window.scrollTo(0, 0);
    render.last = location.hash;
    document.title = v === 'garage' ? t('appName') : (document.querySelector('h1') ? document.querySelector('h1').textContent + ' · ' : '') + t('appName');
  }
  window.addEventListener('hashchange', () => { if (location.hash === '#/add' && AF && AF.result) resetAF(); render(); });
  window.addEventListener('online', render); window.addEventListener('offline', render);

  async function start() {
    applyTheme();
    try { TABLE = await F.loadTable(); } catch (e) { TABLE = { researched: [], typical: { items: [] } }; }
    if ((TABLE.researched || []).length) { let up = false; S.cars.forEach(c => { if (F.upgradeCar(TABLE, c)) up = true; }); if (up) persist(); }
    if (F.DEMO && !S.cars.length) { await A.example(); nextFirstVisitStep(); return; }
    render();
    nextFirstVisitStep();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    // refresh recalls once a day; if NHTSA is down we keep the last saved list
    let changed = false;
    for (const c of S.cars) { const r = await F.refreshRecalls(c, false); if (!r.cached) changed = true; }
    if (changed) { persist(); render(); }
    maybeNotify();
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // a new version took over: reload once so the new files are used now, not on the next visit
    const hadOld = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadOld && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(reg => reg.update()).catch(() => {});
  }
  start();
  window.__fmm = { S, render };
})();
