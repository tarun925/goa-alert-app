/* Goa Live Alerts prototype: application logic.
   The app opens on a start screen. Choosing a user builds that user's interface:
     - tourist, resident, field officer: a phone-style app
     - desk officer, nodal officer, control room: a desktop console
     - senior official: a read-only dashboard
   State lives in memory and is saved to localStorage so a report survives a user switch or reload.
   There is no server: "departments" and "citizens" are simulated in this browser. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const LS_KEY = 'goa-live-alerts-demo-v3';
  const OVERDUE_MIN = 30;                         // a report not handled within this time is flagged
  const PHONE = ['tourist', 'resident', 'field']; // roles shown as a phone app
  const STAFF = ['field', 'desk', 'nodal'];       // roles that belong to one department
  const OPEN = ['submitted', 'verifying', 'confirmed', 'approval'];
  const STATUS = {
    submitted: 'Submitted', verifying: 'Under verification', confirmed: 'Confirmed on site', approval: 'Awaiting approval',
    published: 'Published', resolved: 'Resolved', rejected: 'Rejected', duplicate: 'Duplicate'
  };
  const SEV_RANK = { crit: 0, warn: 1, info: 2 };
  const GOA_BOUNDS = [[14.88, 73.66], [15.82, 74.36]];

  const ROLES = {
    tourist:  { name: 'Tourist',        group: 'pub', kind: 'Phone app',    icon: 'compass', tab: 'today',  line: 'Is it safe where I am today? No sign-in needed.',
      points: ['One status card instead of a long list', 'Beach, sea and road conditions for the chosen area', 'SOS is always one tap away', 'Power and water cuts are hidden'], next: 'resident' },
    resident: { name: 'Resident',       group: 'pub', kind: 'Phone app',    icon: 'home',    tab: 'alerts', line: 'Alerts for my places. Report a problem and track it.',
      points: ['Alerts only for saved places', 'Report an incident with a pin on the map', 'Track each report until it is resolved', 'Official fact checks for rumours'], next: 'desk', nextHint: 'Send a report, then see it arrive at the department.' },
    field:    { name: 'Field officer',  group: 'gov', kind: 'Phone app',    icon: 'pin',     tab: 'verify', line: 'Check citizen reports on site and close incidents.',
      points: ['A task list, built for one hand', 'Confirm or reject a report from the spot', 'Mark an incident resolved when fixed', 'Sees only their own department'], next: 'desk', nextHint: 'Confirm a report, then publish it from the desk.' },
    desk:     { name: 'Desk officer',   group: 'gov', kind: 'Web console',  icon: 'monitor', line: 'Handle incoming reports and publish alerts.' },
    nodal:    { name: 'Nodal officer',  group: 'gov', kind: 'Web console',  icon: 'shield',  line: 'Approve critical alerts and watch department figures.' },
    control:  { name: 'Control room',   group: 'gov', kind: 'Wall console', icon: 'grid',    line: 'Every department on one live map. Escalate and broadcast.' },
    senior:   { name: 'Senior official', group: 'gov', kind: 'Dashboard',   icon: 'chart',   line: 'A read-only summary of the whole state.' }
  };

  // ---------- Icons (simple line drawings, 24 x 24) ----------
  const PATHS = {
    traffic: 'M9 3h6l4 15H5zM3 21h18M8 9h8M6.5 14h11',
    beach: 'M2 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0M2 16c2-3 4-3 6 0s4 3 6 0 4-3 6 0',
    weather: 'M7 18a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.6 1.5A3.5 3.5 0 0 1 17 18z',
    utility: 'M13 2 4 14h7l-1 8 9-12h-7z',
    ferry: 'M3 15h18l-3 5H6zM12 15V4l6 8',
    event: 'M5 21V4M5 4h12l-2 4 2 4H5',
    safety: 'M12 3 2 20h20zM12 10v5M12 17.5v.5',
    compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
    home: 'M3 11 12 3l9 8M5 10v10h14V10',
    pin: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
    grid: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
    chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
    back: 'M15 6l-6 6 6 6', arrow: 'M5 12h14M13 6l6 6-6 6', plus: 'M12 5v14M5 12h14', check: 'M5 12l5 5 9-10',
    list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    report: 'M4 10v4h3l6 4V6l-6 4zM17 9a4 4 0 0 1 0 6',
    question: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'
  };
  const ic = (name, size) => `<svg width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

  let S;                       // all saved state
  let picking = false;         // true while the user is choosing a location on the map
  let pick = null;             // [lat, lng] chosen on the map
  let pickMarker = null;
  const incoming = [...INCOMING_ALERTS];

  // ---------- State ----------
  function fresh() {
    const now = Date.now();
    return {
      v: 3, role: null, dept: 'traffic', area: 'all', tab: 'today', places: ['panaji', 'margao'], seq: 1,
      alerts: SEED_ALERTS.map((a, i) => ({ ...a, id: 'a' + i, ts: now - a.mins * 6e4, status: 'active', src: CATS[a.cat].dept })),
      reports: SEED_REPORTS.map((r, i) => ({ ...r, id: 'r' + i, ts: now - r.mins * 6e4 }))
    };
  }
  const valid = d => d && d.v === 3 && Array.isArray(d.alerts) && Array.isArray(d.reports);
  function load() {
    try { const d = JSON.parse(localStorage.getItem(LS_KEY)); if (valid(d)) return d; } catch (e) { /* storage unavailable */ }
    return fresh();
  }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }

  // ---------- Helpers ----------
  const areaOf = id => AREAS.find(a => a.id === id) || AREAS[0];
  const isOpen = r => OPEN.includes(r.status);
  const minsOld = t => Math.max(0, Math.round((Date.now() - t) / 6e4));
  const overdue = r => (r.status === 'submitted' || r.status === 'verifying') && minsOld(r.ts) > OVERDUE_MIN;
  function ago(t) {
    const m = minsOld(t);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    if (m < 1440) return Math.floor(m / 60) + ' h ago';
    return Math.floor(m / 1440) + ' d ago';
  }
  const bySeverity = (a, b) => SEV_RANK[a.sev] - SEV_RANK[b.sev] || b.ts - a.ts;
  const activeAlerts = () => S.alerts.filter(a => a.status === 'active').sort(bySeverity);
  const similar = r => S.reports.filter(o => o !== r && isOpen(o) && o.cat === r.cat &&
    Math.abs(o.at[0] - r.at[0]) < 0.02 && Math.abs(o.at[1] - r.at[1]) < 0.02).length;
  const report = id => S.reports.find(r => r.id === id);
  const alertById = id => S.alerts.find(a => a.id === id);
  const linkedReport = a => a.fromReport && report(a.fromReport);

  // Alerts the public sees. Tourists do not see power and water cuts.
  function publicAlerts() {
    let list = activeAlerts();
    if (S.role === 'tourist') {
      list = list.filter(a => a.cat !== 'utility');
      if (S.area !== 'all') list = list.filter(a => a.area === S.area);
    } else if (S.places.length) {
      list = list.filter(a => S.places.includes(a.area));
    }
    return list;
  }

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('on'), 5000);
  }
  function openModal(html) { $('modal').innerHTML = `<div class="dialog" role="dialog" aria-modal="true">${html}</div>`; $('modal').hidden = false; }
  function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; }

  // ---------- Shared pieces of HTML ----------
  const options = (pairs, selected) => pairs.map(([v, n]) => `<option value="${v}"${v === selected ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const areaOptions = (selected, withAll) => options(AREAS.filter(a => withAll || a.id !== 'all').map(a => [a.id, a.name]), selected);
  const catOptions = selected => options(Object.entries(CATS).map(([k, c]) => [k, c.name]), selected);
  const sevOptions = selected => options(Object.entries(SEV), selected);
  const empty = text => `<p class="empty">${text}</p>`;
  const btn = (act, id, label, cls) => `<button type="button" class="btn ${cls || ''}" data-act="${act}" data-id="${id}">${label}</button>`;
  const heading = (title, n) => `<h2 class="h">${title}${n == null ? '' : `<span class="n">${n}</span>`}</h2>`;
  const kpi = (n, label, cls) => `<div class="kpi ${cls || ''}"><b>${n}</b><span>${label}</span></div>`;
  const column = (title, n, lead, body) => `<section class="col">${heading(title, n)}${lead ? `<p class="lead">${lead}</p>` : ''}${body}</section>`;

  function alertCard(a, buttons) {
    return `<article class="acard" data-focus="${a.id}" tabindex="0"><span class="ico ${a.sev}">${ic(a.cat)}</span><div class="abody">
      <div class="meta"><span class="pill ${a.sev}">${SEV[a.sev]}</span><span>${CATS[a.cat].name}</span><span class="ago">${ago(a.ts)}</span></div>
      <h3>${esc(a.title)}</h3><p>${esc(a.place)} · ${esc(a.src)}</p>${buttons ? `<div class="row">${buttons}</div>` : ''}</div></article>`;
  }
  function reportFlags(r) {
    const n = similar(r);
    return (r.escalated ? '<span class="flag esc">Escalated by control room</span>' : '') +
      (overdue(r) ? '<span class="flag esc">Overdue</span>' : '') +
      (r.trusted ? '<span class="flag trust">Trusted reporter</span>' : '') +
      (n ? `<span class="flag sim">${n + 1} similar reports</span>` : '');
  }
  function reportCard(r, buttons, showDept) {
    const flags = reportFlags(r);
    return `<article class="acard" data-focus="${r.id}" tabindex="0"><span class="ico rep">${ic(r.cat)}</span><div class="abody">
      <div class="meta"><span class="pill rep">${STATUS[r.status]}</span><span>${CATS[r.cat].name}</span><span class="ago">${ago(r.ts)}</span></div>
      <h3>${esc(r.title)}</h3><p>${esc(r.place)}${showDept ? ' · ' + esc(CATS[r.cat].dept) : ''}</p>
      ${flags ? `<div class="row">${flags}</div>` : ''}${buttons ? `<div class="row">${buttons}</div>` : ''}</div></article>`;
  }

  // ---------- Public: report form, my reports, fact check ----------
  function reportForm() {
    return `<form data-form="report">
      <div class="field"><label for="rcat">What kind of problem?</label><select id="rcat" name="cat">${catOptions('traffic')}</select></div>
      <div class="field"><label for="rtitle">What did you see?</label><textarea id="rtitle" name="title" required maxlength="140" placeholder="For example: fallen tree blocking one lane"></textarea></div>
      <div class="field"><label for="rplace">Nearest landmark</label><input id="rplace" name="place" required maxlength="80" placeholder="For example: near Mapusa bus stand"></div>
      <div class="field"><label for="rarea">Area</label><select id="rarea" name="area">${areaOptions(S.area === 'all' ? 'panaji' : S.area)}</select></div>
      <div class="row">${btn('pick', '', ic('pin', 16) + ' Drop a pin on the map', 'ghost')}<span class="hint" id="pickstate">${pick ? 'Pin set.' : 'Optional'}</span></div>
      <p class="hint">In the full app you would take a photo here. Photos are left out of this demo.</p>
      <button class="btn big" type="submit">Send report for verification</button>
      <p class="hint">Your report goes to the responsible department. Nobody else sees it until an officer confirms it.</p>
    </form>`;
  }
  function myReports() {
    const mine = S.reports.filter(r => r.mine).sort((a, b) => b.ts - a.ts);
    if (!mine.length) return empty('You have not reported anything yet.');
    const labels = ['Sent', 'Checking', 'Confirmed', 'Published', 'Resolved'];
    const stepOf = { submitted: 0, verifying: 1, confirmed: 2, approval: 2, published: 3, resolved: 4 };
    return mine.map(r => {
      const stopped = r.status === 'rejected' || r.status === 'duplicate';
      const note = r.status === 'rejected' ? (r.note || 'The department could not confirm this report.') : 'Merged with an earlier report of the same incident.';
      return `<article class="acard" data-focus="${r.id}" tabindex="0"><span class="ico rep">${ic(r.cat)}</span><div class="abody">
        <div class="meta"><span class="pill ${stopped ? 'mute' : r.status === 'resolved' ? 'ok' : 'rep'}">${STATUS[r.status]}</span><span class="ago">${ago(r.ts)}</span></div>
        <h3>${esc(r.title)}</h3><p>${esc(r.place)} · sent to ${esc(CATS[r.cat].dept)}</p>
        ${stopped ? `<p class="note">${esc(note)}</p>` : `<ol class="steps">${labels.map((l, i) => `<li class="${i <= stepOf[r.status] ? 'done' : ''}">${l}</li>`).join('')}</ol>`}</div></article>`;
    }).join('');
  }
  function factChecks() {
    return '<p class="lead">Official answers to messages and claims that are going around.</p>' + FACT_CHECKS.map(f =>
      `<article class="acard"><span class="ico ${f.verdict === 'True' ? '' : 'crit'}" style="${f.verdict === 'True' ? 'background:var(--ok)' : ''}">${ic(f.verdict === 'True' ? 'check' : 'question')}</span><div class="abody">
        <div class="meta"><span class="verdict ${f.verdict.toLowerCase()}">${f.verdict}</span><span class="ago">${esc(f.by)}</span></div><h3>${esc(f.claim)}</h3><p>${esc(f.note)}</p></div></article>`).join('');
  }

  // ---------- Phone apps: header, bottom navigation and side notes ----------
  const NAV = {
    tourist:  [['today', 'Today', 'sun'], ['report', 'Report', 'report']],
    resident: [['alerts', 'Alerts', 'list'], ['report', 'Report', 'report'], ['mine', 'My reports', 'check'], ['facts', 'Fact check', 'question']],
    field:    [['verify', 'To verify', 'pin'], ['incidents', 'Incidents', 'safety']]
  };
  function phoneHead() {
    if (S.role === 'tourist') return `<span class="small">You are in</span><select id="area" aria-label="Where are you?">${areaOptions(S.area, true)}</select>`;
    if (S.role === 'resident') return `<span class="small">My places</span><h2>${S.places.length ? S.places.map(p => esc(areaOf(p).name.split(/ &|,/)[0])).join(' · ') : 'All of Goa'}</h2>`;
    return `<span class="small">Field officer</span><h2>${esc(CATS[S.dept].dept)}</h2>`;
  }
  function phoneNav() {
    const items = NAV[S.role];
    if (!items.some(i => i[0] === S.tab)) S.tab = items[0][0];
    return items.map(([k, label, icon]) => `<button type="button" role="tab" aria-selected="${k === S.tab}" data-act="tab" data-id="${k}">${ic(icon, 22)}${label}</button>`).join('') +
      (S.role === 'field' ? '' : `<button type="button" class="sosnav" data-act="sos">${ic('phone', 22)}SOS</button>`);
  }
  function explain() {
    const r = ROLES[S.role];
    return `<span class="kind">${r.kind}</span><h2>${r.name}</h2><p class="lead">${r.line}</p>
      <ul>${r.points.map(p => `<li>${ic('check', 18)}<span>${p}</span></li>`).join('')}</ul>
      <div class="next"><span class="lbl">Next in the story</span>${r.nextHint ? `<p class="hint">${r.nextHint}</p>` : ''}
        ${btn('go', r.next, 'Continue as ' + ROLES[r.next].name + ' ' + ic('arrow', 16))}</div>`;
  }

  // ---------- Views: the content of each user's screen ----------
  const views = {
    tourist() {
      if (S.tab === 'report') return heading('Report a hazard') + reportForm();
      const list = publicAlerts();
      const level = list.some(a => a.sev === 'crit') ? 'crit' : list.some(a => a.sev === 'warn') ? 'warn' : 'ok';
      const headline = { crit: 'Take care today', warn: 'Mostly fine, a few warnings', ok: 'All clear' }[level];
      const line = (icon, label, cats, none) => { const a = list.find(x => cats.includes(x.cat)); return `<li>${ic(icon)}<span><b>${label}</b>${a ? esc(a.title) : none}</span></li>`; };
      return `<div class="status ${level}"><h2>${headline}</h2><ul>
          ${line('beach', 'Beach', ['beach'], 'No beach warnings')}
          ${line('weather', 'Sea and weather', ['weather'], 'No weather warnings')}
          ${line('traffic', 'Roads and ferries', ['traffic', 'ferry'], 'Moving normally')}</ul></div>
        ${heading('Alerts near you', list.length)}
        ${list.map(a => alertCard(a)).join('') || empty('No active alerts here.')}`;
    },

    resident() {
      if (S.tab === 'report') return heading('Report an incident') + reportForm();
      if (S.tab === 'mine') return heading('My reports') + myReports();
      if (S.tab === 'facts') return heading('Fact check') + factChecks();
      const list = publicAlerts();
      const free = AREAS.filter(a => a.id !== 'all' && !S.places.includes(a.id));
      return `<div class="row">${S.places.map(p => `<span class="chip">${esc(areaOf(p).name)}<button type="button" data-act="unplace" data-id="${p}" aria-label="Remove ${esc(areaOf(p).name)}">&times;</button></span>`).join('')}</div>
        ${free.length ? `<div class="field"><label for="addplace">Add a place</label><select id="addplace"><option value="">Choose an area</option>${options(free.map(a => [a.id, a.name]))}</select></div>` : ''}
        ${heading('Alerts for my places', list.length)}
        ${list.map(a => alertCard(a)).join('') || empty('No active alerts for your places.')}`;
    },

    field() {
      if (S.tab === 'incidents') {
        const fix = activeAlerts().filter(a => a.cat === S.dept);
        return heading('Open incidents', fix.length) + '<p class="lead">Mark an incident resolved when it is fixed. The public alert closes at once.</p>' +
          (fix.map(a => alertCard(a, btn('close', a.id, ic('check', 16) + ' Mark resolved'))).join('') || empty('No open incidents for your department.'));
      }
      const verify = S.reports.filter(r => r.cat === S.dept && r.status === 'verifying');
      return heading('To verify on site', verify.length) + '<p class="lead">Reports the desk assigned to you. Go to the place and confirm what you find.</p>' +
        (verify.map(r => reportCard(r, btn('confirm', r.id, ic('check', 16) + ' Confirm on site') + btn('reject', r.id, 'Reject as false', 'danger'))).join('') || empty('Nothing assigned to you right now.'));
    },

    desk() {
      const mine = S.reports.filter(r => r.cat === S.dept);
      const inbox = mine.filter(r => r.status === 'submitted').sort((a, b) => (b.escalated ? 1 : 0) - (a.escalated ? 1 : 0) || (b.trusted ? 1 : 0) - (a.trusted ? 1 : 0) || a.ts - b.ts);
      const checking = mine.filter(r => r.status === 'verifying');
      const ready = mine.filter(r => r.status === 'confirmed');
      const waiting = S.alerts.filter(a => a.cat === S.dept && a.status === 'pending');
      const live = activeAlerts().filter(a => a.cat === S.dept);
      return column('New reports', inbox.length, 'From citizens. Not public.',
          inbox.map(r => reportCard(r, btn('assign', r.id, 'Assign to field') + btn('dup', r.id, 'Duplicate', 'ghost') + btn('reject', r.id, 'Reject', 'danger'))).join('') || empty('No new reports.')) +
        column('Being checked', checking.length, 'With a field officer.',
          checking.map(r => reportCard(r)).join('') || empty('Nothing out for checking.')) +
        column('Ready to publish', ready.length + waiting.length, 'Confirmed on site. Critical needs approval.',
          (ready.map(r => reportCard(r, `<select id="sev-${r.id}" aria-label="Severity">${sevOptions('warn')}</select>` + btn('publish', r.id, 'Publish alert'))).join('') +
           waiting.map(a => alertCard(a, '<span class="flag esc">Waiting for nodal officer</span>')).join('')) || empty('Nothing waiting.')) +
        column('Live alerts', live.length, 'Visible to the public now.',
          live.map(a => alertCard(a, btn('close', a.id, 'Close alert', 'ghost'))).join('') || empty('No live alerts.'));
    },

    nodal() {
      const waiting = S.alerts.filter(a => a.cat === S.dept && a.status === 'pending');
      const mine = S.reports.filter(r => r.cat === S.dept && isOpen(r));
      const live = activeAlerts().filter(a => a.cat === S.dept);
      return column('Awaiting your approval', waiting.length, 'Critical alerts stay hidden until you approve.',
          waiting.map(a => alertCard(a, btn('approve', a.id, ic('check', 16) + ' Approve and publish') + btn('sendback', a.id, 'Send back', 'danger'))).join('') || empty('Nothing to approve.')) +
        column('Reports in progress', mine.length, 'Being handled by your desk and field staff.',
          mine.map(r => reportCard(r)).join('') || empty('No open reports.')) +
        column('Live alerts', live.length, 'Visible to the public now.',
          live.map(a => alertCard(a)).join('') || empty('No live alerts.'));
    },

    control() {
      const live = activeAlerts();
      const open = S.reports.filter(isOpen).sort((a, b) => (overdue(b) ? 1 : 0) - (overdue(a) ? 1 : 0) || similar(b) - similar(a) || a.ts - b.ts);
      const crit = live.filter(a => a.sev === 'crit');
      return `<div class="stack">${heading('Critical now', crit.length)}${crit.map(a => alertCard(a)).join('') || empty('No critical alerts.')}</div>
        <div class="stack">${heading('Citizen reports, all departments', open.length)}
          <p class="lead">Overdue means not handled within ${OVERDUE_MIN} minutes. Several reports from one place suggest a real incident.</p>
          ${open.map(r => reportCard(r, r.escalated || r.status !== 'submitted' ? '' : btn('escalate', r.id, 'Escalate to ' + esc(CATS[r.cat].dept)), true)).join('') || empty('No open reports.')}</div>`;
    },

    senior() {
      const live = activeAlerts();
      const open = S.reports.filter(isOpen);
      const perCat = Object.keys(CATS).map(k => [k, live.filter(a => a.cat === k).length]);
      const max = Math.max(1, ...perCat.map(p => p[1]));
      const perArea = AREAS.filter(a => a.id !== 'all').map(a => [a.name, live.filter(x => x.area === a.id).length, live.filter(x => x.area === a.id && x.sev === 'crit').length])
        .filter(r => r[1]).sort((a, b) => b[1] - a[1]);
      const crit = live.filter(a => a.sev === 'crit');
      return `<div class="dash-inner">
        <div><span class="lbl">Senior official · read only</span><h2 class="big">Goa today</h2></div>
        <div class="tiles">
          <div class="tile"><b>${live.length}</b><span>active alerts</span></div>
          <div class="tile crit"><b>${crit.length}</b><span>critical</span></div>
          <div class="tile"><b>${open.length}</b><span>open citizen reports</span></div>
          <div class="tile warn"><b>${open.filter(overdue).length}</b><span>overdue reports</span></div>
          <div class="tile"><b>${S.alerts.filter(a => a.status === 'pending').length}</b><span>awaiting approval</span></div></div>
        <div class="grid2">
          <div class="boxed">${heading('Active alerts by category')}<div class="bars">${perCat.map(([k, n]) => `<span>${CATS[k].name}</span><i style="width:${n / max * 100}%"></i><b>${n}</b>`).join('')}</div></div>
          <div class="boxed">${heading('Busiest areas')}<div class="tablewrap"><table><thead><tr><th>Area</th><th class="n">Alerts</th><th class="n">Critical</th></tr></thead><tbody>
            ${perArea.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td></tr>`).join('')}</tbody></table></div></div>
        </div>
        <div class="boxed">${heading('Departments')}<div class="tablewrap"><table><thead><tr><th>Department</th><th class="n">Active alerts</th><th class="n">Open reports</th><th class="n">Overdue</th><th class="n">Rejected</th></tr></thead><tbody>
          ${Object.entries(CATS).map(([k, c]) => { const rs = S.reports.filter(r => r.cat === k); return `<tr><td>${esc(c.dept)}</td><td class="n">${live.filter(a => a.cat === k).length}</td><td class="n">${rs.filter(isOpen).length}</td><td class="n">${rs.filter(overdue).length}</td><td class="n">${rs.filter(r => r.status === 'rejected').length}</td></tr>`; }).join('')}
          </tbody></table></div></div>
        <div class="boxed">${heading('Critical incidents now', crit.length)}${crit.map(a => alertCard(a)).join('') || empty('No critical incidents.')}</div>
      </div>`;
    }
  };

  // Header of a department console: title, figures and the main action.
  function consoleHead() {
    const live = activeAlerts();
    if (S.role === 'control') {
      const open = S.reports.filter(isOpen);
      return `<div><span class="small">State control room</span><h2>All departments, live</h2></div>
        <div class="kpis">${kpi(live.length, 'active alerts')}${kpi(live.filter(a => a.sev === 'crit').length, 'critical', 'crit')}${kpi(open.length, 'open reports')}${kpi(open.filter(overdue).length, 'overdue', 'warn')}
          ${btn('broadcast', '', 'Emergency broadcast', 'sos')}</div>`;
    }
    const mine = S.reports.filter(r => r.cat === S.dept);
    const figures = kpi(live.filter(a => a.cat === S.dept).length, 'live alerts') + kpi(mine.filter(isOpen).length, 'open reports') + kpi(mine.filter(overdue).length, 'overdue', 'warn');
    if (S.role === 'nodal') return `<div><span class="small">Nodal officer</span><h2>${esc(CATS[S.dept].dept)}</h2></div><div class="kpis">${figures}${kpi(mine.filter(r => r.status === 'rejected').length, 'rejected')}</div>`;
    return `<div><span class="small">Desk console</span><h2>${esc(CATS[S.dept].dept)}</h2></div><div class="kpis">${figures}${btn('newalert', '', ic('plus', 16) + ' New alert')}</div>`;
  }

  // ---------- Map ----------
  const mapEl = $('map');
  const map = L.map(mapEl, { zoomControl: true, zoomSnap: 0.25 }).fitBounds(GOA_BOUNDS);
  map.createPane('base'); map.getPane('base').style.zIndex = 300;
  const markerLayer = L.layerGroup().addTo(map);
  let markers = {};

  // Real map tiles from OpenStreetMap. If they cannot load (offline, or blocked by the host),
  // a simplified outline of Goa is drawn instead so the demo still works.
  let tilesLoaded = false, fallback = null;
  const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' });
  tiles.on('tileload', () => { tilesLoaded = true; if (fallback) { map.removeLayer(fallback); fallback = null; } });
  tiles.on('tileerror', () => { if (!tilesLoaded && !fallback) fallback = schematic().addTo(map); });
  tiles.addTo(map);

  function schematic() {
    const g = L.layerGroup();
    L.polygon(GOA_OUTLINE, { pane: 'base', className: 'land-shape', color: '#a9bdb0', weight: 1.5, fillColor: '#f1f3e8', fillOpacity: 1, interactive: false }).addTo(g);
    GOA_RIVERS.forEach(r => L.polyline(r, { pane: 'base', color: '#bfe0e3', weight: 6, interactive: false }).addTo(g));
    L.polyline(GOA_NH66, { pane: 'base', color: '#d7b38c', weight: 2.5, interactive: false }).addTo(g);
    GOA_TOWNS.forEach(([name, lat, lng]) => L.circleMarker([lat, lng], { pane: 'base', radius: 2.5, color: '#5d6f75', fillOpacity: 1, weight: 0, interactive: false })
      .bindTooltip(name, { permanent: true, direction: 'right', className: 'town-lbl', offset: [4, 0] }).addTo(g));
    return g;
  }

  const pinIcon = (cls, icon) => L.divIcon({ className: '', html: `<div class="pin ${cls}">${ic(icon, 16)}</div>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
  function alertDetail(a) {
    return `<div class="row"><span class="pill ${a.sev}">${SEV[a.sev]}</span><span class="lbl">${CATS[a.cat].name}</span></div><h2>${esc(a.title)}</h2><p>${esc(a.body)}</p>
      <p class="todo"><strong>What to do:</strong> ${esc(a.advice)}</p>
      <dl><dt>Where</dt><dd>${esc(a.place)}</dd><dt>Issued</dt><dd>${ago(a.ts)} by ${esc(a.src)}</dd><dt>In effect</dt><dd>${esc(a.until)}</dd></dl>`;
  }
  function reportDetail(r) {
    return `<div class="row"><span class="pill rep">${STATUS[r.status]}</span><span class="lbl">Citizen report</span></div><h2>${esc(r.title)}</h2>
      <dl><dt>Where</dt><dd>${esc(r.place)}</dd><dt>Sent</dt><dd>${ago(r.ts)} to ${esc(CATS[r.cat].dept)}</dd></dl>
      <p class="todo">${r.status === 'rejected' ? esc(r.note || 'Not confirmed.') : 'Not public until the department confirms it.'}</p>`;
  }
  function drawMarkers() {
    markerLayer.clearLayers(); markers = {};
    let alerts = [], reports = [];
    if (S.role === 'tourist' || S.role === 'resident') alerts = publicAlerts();
    else if (STAFF.includes(S.role)) { alerts = activeAlerts().filter(a => a.cat === S.dept); reports = S.reports.filter(r => r.cat === S.dept && isOpen(r)); }
    else if (S.role === 'control') { alerts = activeAlerts(); reports = S.reports.filter(isOpen); }
    if (S.role === 'resident') reports = S.reports.filter(r => r.mine && isOpen(r));
    const phone = PHONE.includes(S.role);
    const add = (item, icon, html, z) => {
      const m = L.marker(item.at, { icon, zIndexOffset: z, keyboard: false }).addTo(markerLayer);
      // While the user is dropping a pin, a tap on a marker sets the pin there instead of opening it.
      m.on('click', e => { if (picking) { m.closePopup(); setPick(e.latlng); } else if (phone) showDetail(item.id); });
      if (!phone) m.bindPopup(html, { maxWidth: 280 });
      markers[item.id] = m;
    };
    reports.forEach(r => add(r, pinIcon('rep', r.cat), reportDetail(r), 0));
    [...alerts].reverse().forEach(a => add(a, pinIcon(a.sev, a.cat), alertDetail(a), a.sev === 'crit' ? 1000 : a.sev === 'warn' ? 500 : 100));
  }
  function showDetail(id) {
    const a = alertById(id), r = report(id);
    if (a) openModal(alertDetail(a) + btn('closemodal', '', 'Close', 'ghost'));
    else if (r) openModal(reportDetail(r) + btn('closemodal', '', 'Close', 'ghost'));
  }
  function focusOn(id) {
    const item = alertById(id) || report(id);
    if (!item) return;
    if (S.role !== 'senior') map.setView(item.at, Math.max(map.getZoom(), 13));
    if (PHONE.includes(S.role) || S.role === 'senior') showDetail(id);
    else if (markers[id]) markers[id].openPopup();
  }
  function viewArea() {
    const a = S.role === 'tourist' ? areaOf(S.area) : AREAS[0];
    if (a.id === 'all') map.fitBounds(GOA_BOUNDS); else map.setView(a.c, PHONE.includes(S.role) ? a.z - 1 : a.z);
  }
  function stopPicking() { picking = false; $('pickhint').hidden = true; }
  function clearPick() { pick = null; stopPicking(); if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; } }
  function setPick(latlng) {
    pick = [latlng.lat, latlng.lng];
    if (pickMarker) map.removeLayer(pickMarker);
    pickMarker = L.marker(pick, { icon: pinIcon('picked', 'pin'), zIndexOffset: 2000, interactive: false }).addTo(map);
    stopPicking();
    const s = $('pickstate'); if (s) s.textContent = 'Pin set.';
  }
  map.on('click', e => { if (picking) setPick(e.latlng); });

  // ---------- Start screen ----------
  function drawStart() {
    const group = (key, title) => `<div class="group"><h3>${title}</h3><div class="rolegrid">${Object.entries(ROLES).filter(([, r]) => r.group === key).map(([k, r]) =>
      `<button type="button" class="rolecard" data-act="go" data-id="${k}"><span class="ricon">${ic(r.icon, 24)}</span><b>${r.name}</b><span>${r.line}</span><em>${r.kind}${ic('arrow', 18)}</em></button>`).join('')}</div></div>`;
    $('roles').innerHTML = group('pub', 'Public') + group('gov', 'Government');
    // Decorative map of Goa with the sample alerts as glowing dots.
    const P = ([lat, lng]) => [((lng - 73.6) * 964).toFixed(1), ((15.85 - lat) * 1000).toFixed(1)];
    const d = pts => pts.map((p, i) => (i ? 'L' : 'M') + P(p)).join('');
    $('heromap').setAttribute('viewBox', '20 20 740 960');
    $('heromap').innerHTML = `<path class="land" d="${d(GOA_OUTLINE)}Z"/>` + GOA_RIVERS.map(r => `<path class="river" d="${d(r)}"/>`).join('') +
      SEED_ALERTS.map((a, i) => { const [x, y] = P(a.at); return (a.sev === 'crit' ? `<circle class="ring" cx="${x}" cy="${y}" r="9"/>` : '') + `<circle class="dot ${a.sev}" cx="${x}" cy="${y}" r="${a.sev === 'crit' ? 8 : 5.5}" opacity="${a.sev === 'info' ? .6 : 1}"/>`; }).join('');
  }

  // ---------- Entering and leaving a user's app ----------
  function shell(role) {
    if (PHONE.includes(role)) return `<div class="stage"><div class="phone"><div class="ph-head" id="head"></div><div class="mapslot" id="mapslot"></div><div class="sheet" id="content"></div><nav class="ph-nav" id="nav" role="tablist"></nav></div><aside class="explain" id="explain"></aside></div>`;
    if (role === 'senior') return '<div class="dash" id="content"></div>';
    return `<div class="console ${role}"><div class="con-head" id="head"></div><div class="con-body"><div class="board" id="content"></div><div class="mapslot" id="mapslot"></div></div></div>`;
  }
  function enter(role) {
    S.role = role; S.tab = ROLES[role].tab || ''; clearPick(); closeModal();
    $('park').appendChild(mapEl);                    // keep the map alive while the shell is rebuilt
    document.body.dataset.role = role;
    $('start').hidden = true; $('app').hidden = false;
    $('shell').innerHTML = shell(role);
    const slot = $('mapslot');
    if (slot) { slot.appendChild(mapEl); map.invalidateSize(); viewArea(); }
    render();
    if (slot) setTimeout(() => { map.invalidateSize(); viewArea(); }, 60);
  }
  function home() {
    S.role = null; clearPick(); closeModal(); save();
    $('park').appendChild(mapEl);
    delete document.body.dataset.role;
    $('app').hidden = true; $('start').hidden = false; $('shell').innerHTML = '';
    window.scrollTo(0, 0);
  }

  // ---------- Render the current user's screen ----------
  function render() {
    if (!S.role) return;
    $('role').value = S.role;
    $('dept').hidden = $('deptLbl').hidden = !STAFF.includes(S.role);
    $('dept').value = S.dept;
    const content = $('content'), scroll = content.scrollTop;
    if (PHONE.includes(S.role)) { $('head').innerHTML = phoneHead(); $('nav').innerHTML = phoneNav(); $('explain').innerHTML = explain(); }
    else if (S.role !== 'senior') $('head').innerHTML = consoleHead();
    content.innerHTML = views[S.role]();
    content.scrollTop = scroll;
    drawMarkers();
    save();
  }
  const formOnScreen = () => !$('modal').hidden || [...document.querySelectorAll('#content form')].some(f => f.offsetParent !== null);

  // ---------- Actions (buttons) ----------
  const actions = {
    go(id) { enter(id); return false; },
    home() { home(); return false; },
    tab(id) { S.tab = id; clearPick(); $('content').scrollTop = 0; },
    closemodal() { closeModal(); return false; },
    pick() { picking = true; $('pickhint').hidden = false; return false; },
    unplace(id) { S.places = S.places.filter(p => p !== id); },
    sos() {
      openModal(`<h2>Emergency help</h2><p class="lead">In the full app, one tap calls 112 and shares your location. In this demo, the numbers are shown.</p>
        <ul class="nums"><li><span>All emergencies</span><b>112</b></li><li><span>Ambulance</span><b>108</b></li><li><span>Tourist helpline</span><b>1363</b></li></ul>${btn('closemodal', '', 'Close', 'ghost')}`);
      return false;
    },

    // Desk officer
    assign(id) { report(id).status = 'verifying'; toast('Assigned to a field officer. Open the Field officer app to check it on site.'); },
    dup(id) { report(id).status = 'duplicate'; toast('Marked as a duplicate. The reporter is told.'); },
    publish(id) {
      const r = report(id), sev = ($('sev-' + id) || {}).value || 'warn';
      S.alerts.push({ id: 'p' + S.seq++, cat: r.cat, sev, title: r.title, place: r.place, area: r.area, at: r.at, ts: Date.now(),
        body: 'Reported by a citizen and confirmed on site by ' + CATS[r.cat].dept + '.', advice: 'Take care in this area and follow instructions from staff on site.',
        until: 'Until resolved', src: CATS[r.cat].dept, fromReport: r.id, status: sev === 'crit' ? 'pending' : 'active' });
      r.status = sev === 'crit' ? 'approval' : 'published';
      toast(sev === 'crit' ? 'Critical alert sent to the nodal officer for approval.' : 'Published. The public can now see this alert.');
    },
    close(id) {
      const a = alertById(id); a.status = 'closed';
      const r = linkedReport(a); if (r) r.status = 'resolved';
      toast('Alert closed and removed from the public map.');
    },
    newalert() {
      const tpl = TEMPLATES[S.dept];
      openModal(`<h2>New alert</h2><p class="lead">${esc(CATS[S.dept].dept)}. Critical alerts go to the nodal officer first.</p><form data-form="alert">
        <div class="field"><label for="atitle">Headline</label><input id="atitle" name="title" required maxlength="90" value="${esc(tpl[0])}"></div>
        <div class="field"><label for="aadvice">What people should do</label><input id="aadvice" name="advice" required maxlength="140" value="${esc(tpl[1])}"></div>
        <div class="field"><label for="aplace">Place</label><input id="aplace" name="place" required maxlength="80"></div>
        <div class="field"><label for="aarea">Area</label><select id="aarea" name="area">${areaOptions('panaji')}</select></div>
        <div class="field"><label for="asev">Severity</label><select id="asev" name="sev">${sevOptions('info')}</select></div>
        <div class="field"><label for="auntil">In effect until</label><input id="auntil" name="until" required maxlength="40" value="Until 6 pm"></div>
        <div class="row"><button class="btn" type="submit">Publish</button>${btn('closemodal', '', 'Cancel', 'ghost')}</div></form>`);
      return false;
    },

    // Field officer (reject is also available to the desk)
    confirm(id) { report(id).status = 'confirmed'; toast('Confirmed on site. The desk can now publish it.'); },
    reject(id) {
      const r = report(id); r.status = 'rejected';
      r.note = 'Checked by ' + CATS[r.cat].dept + ': this could not be confirmed.';
      toast('Rejected. It will not be published, and the reporter is told why.');
    },

    // Nodal officer
    approve(id) {
      const a = alertById(id); a.status = 'active'; a.ts = Date.now();
      const r = linkedReport(a); if (r) r.status = 'published';
      toast('Approved and published.');
    },
    sendback(id) {
      const a = alertById(id), r = linkedReport(a);
      S.alerts = S.alerts.filter(x => x !== a);
      if (r) r.status = 'confirmed';
      toast('Sent back to the desk.');
    },

    // Control room
    escalate(id) { const r = report(id); r.escalated = true; toast('Escalated to ' + CATS[r.cat].dept + '. It now sits at the top of their queue.'); },
    broadcast() {
      openModal(`<h2>Emergency broadcast</h2><p class="lead">Sends a critical alert to everyone in the chosen area.</p><form data-form="broadcast">
        <div class="field"><label for="barea">Area</label><select id="barea" name="area">${areaOptions('all', true)}</select></div>
        <div class="field"><label for="btitle">Message</label><input id="btitle" name="title" required maxlength="90" placeholder="For example: cyclone warning, stay indoors"></div>
        <div class="field"><label for="badvice">What people should do</label><input id="badvice" name="advice" required maxlength="140"></div>
        <label class="row"><input type="checkbox" id="bdeclared" name="declared" required> An emergency has been declared for this area</label>
        <div class="row"><button class="btn sos" type="submit">Send broadcast</button>${btn('closemodal', '', 'Cancel', 'ghost')}</div></form>`);
      return false;
    }
  };

  // ---------- Forms ----------
  const forms = {
    report(d) {
      const a = areaOf(d.area);
      S.reports.push({ id: 'u' + S.seq++, cat: d.cat, title: d.title.trim(), place: d.place.trim(), area: a.id, at: pick || a.c, ts: Date.now(), status: 'submitted', mine: true });
      S.tab = S.role === 'resident' ? 'mine' : 'today';
      toast('Report sent to ' + CATS[d.cat].dept + ' for verification. It is not public yet.');
    },
    alert(d) {
      const a = areaOf(d.area), crit = d.sev === 'crit';
      S.alerts.push({ id: 'p' + S.seq++, cat: S.dept, sev: d.sev, title: d.title.trim(), place: d.place.trim(), area: a.id, at: a.c, ts: Date.now(),
        body: 'Issued by ' + CATS[S.dept].dept + '.', advice: d.advice.trim(), until: d.until.trim(), src: CATS[S.dept].dept, status: crit ? 'pending' : 'active' });
      toast(crit ? 'Critical alert sent to the nodal officer for approval.' : 'Alert published.');
    },
    broadcast(d) {
      const a = areaOf(d.area);
      S.alerts.push({ id: 'p' + S.seq++, cat: 'weather', sev: 'crit', title: d.title.trim(), place: a.name, area: a.id === 'all' ? 'panaji' : a.id, at: a.c, ts: Date.now(),
        body: 'Emergency broadcast from the State Control Room.', advice: d.advice.trim(), until: 'Until further notice', src: 'State Control Room', status: 'active' });
      toast('Emergency broadcast sent to everyone in ' + a.name + '.');
    }
  };

  // ---------- Events ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b) {
      const act = actions[b.dataset.act];
      if (act && act(b.dataset.id) !== false) render();
      return;
    }
    if (e.target === $('modal')) { closeModal(); return; }
    const card = e.target.closest('[data-focus]');
    if (card && !e.target.closest('button, select, input, textarea, a, label')) focusOn(card.dataset.focus);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-focus]')) focusOn(e.target.dataset.focus);
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const handler = forms[e.target.dataset.form];
    if (!handler) return;
    handler(Object.fromEntries(new FormData(e.target)));
    clearPick(); closeModal(); render();
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'role') enter(t.value);
    else if (t.id === 'dept') { S.dept = t.value; clearPick(); render(); }
    else if (t.id === 'area') { S.area = t.value; render(); viewArea(); }
    else if (t.id === 'addplace' && t.value) { S.places.push(t.value); render(); }
  });
  $('reset').addEventListener('click', () => { const keep = { role: S.role, tab: S.tab, dept: S.dept }; S = Object.assign(fresh(), keep); clearPick(); render(); toast('Demo data reset.'); });

  // ---------- Simulated live updates ----------
  setInterval(() => {
    if (!incoming.length) return;
    const a = incoming.shift();
    S.alerts.push({ ...a, id: 'n' + S.seq++, ts: Date.now(), status: 'active', src: CATS[a.cat].dept });
    save();
    if (!S.role || formOnScreen()) return;       // do not wipe a form someone is filling in
    render();
    if (S.role !== 'senior') toast('New ' + SEV[a.sev].toLowerCase() + ' alert: ' + a.title);
  }, 25000);
  setInterval(() => { if (S.role && !formOnScreen()) render(); }, 60000);

  // ---------- Start ----------
  function start(saved) {
    const resumed = valid(saved);
    S = resumed ? saved : load();
    document.querySelector('.demobar .back').innerHTML = ic('back', 16) + ' All users';
    $('role').innerHTML = options(Object.entries(ROLES).map(([k, r]) => [k, r.name]));
    $('dept').innerHTML = options(Object.entries(CATS).map(([k, c]) => [k, c.dept]), S.dept);
    drawStart();
    if (resumed && S.role) enter(S.role); else S.role = null;   // a normal page load always opens on the start screen
  }
  // When hosted as a Claude artifact, state is carried across page updates. Elsewhere this is skipped.
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => S);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
