/* SITEPILOT ChangeOrder - shared cost-line editor + T&M tickets */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, C = SP.Calc, e = U.esc, m = U.money;
  const V = (SP.V = SP.V || {});

  /* =================== shared line editor =================== */
  const num = (label, bind, val, o) => `<label class="cell ${o && o.cls ? o.cls : ''}"><span>${label}</span><input type="number" inputmode="decimal" step="any" min="0" data-bind="${bind}" data-num value="${e(val === 0 || val ? val : '')}" ${o && o.ph ? `placeholder="${o.ph}"` : ''}></label>`;
  const txt = (label, bind, val, o) => `<label class="cell ${o && o.cls ? o.cls : ''}"><span>${label}</span><input type="text" data-bind="${bind}" value="${e(val || '')}" ${o && o.list ? `list="${o.list}"` : ''} ${o && o.ph ? `placeholder="${e(o.ph)}"` : ''}></label>`;
  const out = (label, key) => `<div class="cell out"><span>${label}</span><b data-out="${key}"></b></div>`;
  const rm = (path) => `<button type="button" class="icon-btn rm" data-rm="${path}" aria-label="Remove line">${UI.icon('trash')}</button>`;

  const Lines = (SP.Lines = {
    html(doc) {
      const r = S.settings.rates;
      return `
      <datalist id="dl-classes">${r.labourClasses.map((c) => `<option value="${e(c.name)}">`).join('')}</datalist>
      <datalist id="dl-equip">${r.equipment.map((c) => `<option value="${e(c.name)}">`).join('')}</datalist>
      <datalist id="dl-units">${['ea', 'ft', 'lf', 'lot', 'box', 'roll', 'hr', 'day', 'cu yd', 'lb', 'set', 'pr'].map((u) => `<option value="${u}">`).join('')}</datalist>
      <div class="card"><div class="card-h"><h2>${UI.icon('customer')} Labor</h2><span class="muted small">Total: <b data-tot="labourC"></b></span></div>
        <div class="lines">${(doc.labour || []).map((l, i) => `<div class="line line-lab">
          ${txt('Employee / crew', `labour.${i}.employee`, l.employee, { cls: 'w-emp', ph: 'Name or crew' })}
          ${txt('Classification', `labour.${i}.classification`, l.classification, { cls: 'w-cls', list: 'dl-classes' })}
          ${num('Rate ' + U.currencySymbol() + '/hr', `labour.${i}.rate`, l.rate, { cls: 'w-m' })}
          ${rm('labour.' + i)}
          ${num('Workers', `labour.${i}.workers`, l.workers, { cls: 'w-s w-wk' })}
          ${num('Reg hrs', `labour.${i}.reg`, l.reg, { cls: 'w-s' })}
          ${num('OT hrs', `labour.${i}.ot`, l.ot, { cls: 'w-s' })}
          ${num('DT hrs', `labour.${i}.dt`, l.dt, { cls: 'w-s' })}
          ${out('Line total', 'labour.' + i)}</div>`).join('') || '<p class="muted small none">No labor lines.</p>'}</div>
        <button type="button" class="btn sm ghost" data-add="labour">${UI.icon('plus')} Add labor</button></div>

      <div class="card"><div class="card-h"><h2>${UI.icon('bolt')} Material</h2><span class="muted small">Total: <b data-tot="materialC"></b></span></div>
        <div class="lines">${(doc.materials || []).map((x, i) => `<div class="line line-mat">
          ${txt('Description', `materials.${i}.desc`, x.desc, { cls: 'w-desc', ph: 'e.g. 3/4" EMT conduit' })}
          ${num('Qty', `materials.${i}.qty`, x.qty, { cls: 'w-s' })}
          ${txt('Unit', `materials.${i}.unit`, x.unit, { cls: 'w-xs', list: 'dl-units' })}
          ${num('Unit price', `materials.${i}.unitPrice`, x.unitPrice, { cls: 'w-m' })}
          ${num('Markup %', `materials.${i}.markupPct`, x.markupPct, { cls: 'w-s' })}
          ${out('Extended', 'materials.' + i)}${rm('materials.' + i)}</div>`).join('') || '<p class="muted small none">No material lines.</p>'}</div>
        <button type="button" class="btn sm ghost" data-add="materials">${UI.icon('plus')} Add material</button></div>

      <div class="card"><div class="card-h"><h2>${UI.icon('settings')} Equipment</h2><span class="muted small">Total: <b data-tot="equipmentC"></b></span></div>
        <div class="lines">${(doc.equipment || []).map((x, i) => `<div class="line line-eq">
          ${txt('Equipment', `equipment.${i}.desc`, x.desc, { cls: 'w-desc', list: 'dl-equip' })}
          ${num('Qty', `equipment.${i}.qty`, x.qty, { cls: 'w-s' })}
          ${num('Hours', `equipment.${i}.hours`, x.hours, { cls: 'w-s' })}
          ${num('Rate ' + U.currencySymbol() + '/hr', `equipment.${i}.rate`, x.rate, { cls: 'w-m' })}
          ${out('Total', 'equipment.' + i)}${rm('equipment.' + i)}</div>`).join('') || '<p class="muted small none">No equipment lines.</p>'}</div>
        <button type="button" class="btn sm ghost" data-add="equipment">${UI.icon('plus')} Add equipment</button></div>

      <div class="card"><div class="card-h"><h2>${UI.icon('dollar')} Additional costs</h2><span class="muted small">Total: <b data-tot="extrasC"></b></span></div>
        <div class="line line-ex">
          ${num('Freight', 'extras.freight', doc.extras.freight, { cls: 'w-m' })}
          ${num('Rental charges', 'extras.rental', doc.extras.rental, { cls: 'w-m' })}
          ${num('Disposal', 'extras.disposal', doc.extras.disposal, { cls: 'w-m' })}
          ${num('Other expenses', 'extras.other', doc.extras.other, { cls: 'w-m' })}
          ${txt('Other – description', 'extras.otherNote', doc.extras.otherNote, { cls: 'w-desc' })}
        </div></div>`;
    },
    totalsHtml(doc) {
      const c = C.cfg(doc);
      const sel = (bind, val, opts) => `<select data-bind="${bind}">${opts.map(([v, l]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
      return `<div class="totals-card card">
        <div class="card-h"><h2>Pricing summary</h2></div>
        <table class="calc-tbl"><tbody data-explain></tbody></table>
        <details class="calc-set"><summary>${UI.icon('settings')} Pricing settings for this document</summary>
          <p class="muted small">Copied from Settings when the document was created. Changes here affect this document only.</p>
          <div class="calc-grid">
            <label>Overtime ×<input type="number" step="any" min="0" data-bind="calc.otMult" data-num value="${e(c.otMult)}"></label>
            <label>Double-time ×<input type="number" step="any" min="0" data-bind="calc.dtMult" data-num value="${e(c.dtMult)}"></label>
            <label>Overhead %<input type="number" step="any" min="0" data-bind="calc.overheadPct" data-num value="${e(c.overheadPct)}"></label>
            <label>Profit %<input type="number" step="any" min="0" data-bind="calc.profitPct" data-num value="${e(c.profitPct)}"></label>
            <label class="span2">Apply overhead &amp; profit to ${sel('calc.opBase', c.opBase, [['all', 'All direct costs'], ['noMaterials', 'Direct costs except materials (already marked up)']])}</label>
            <label class="span2">Profit calculated on ${sel('calc.profitBase', c.profitBase, [['direct', 'Direct cost'], ['directPlusOverhead', 'Direct cost + overhead (compounded)']])}</label>
            <label>Tax %<input type="number" step="any" min="0" data-bind="calc.taxPct" data-num value="${e(c.taxPct)}"></label>
            <label>Tax applies to ${sel('calc.taxBase', c.taxBase, [['none', 'No tax'], ['materials', 'Materials only'], ['subtotal', 'Whole subtotal']])}</label>
          </div>
          <button type="button" class="btn sm ghost" data-reset-calc>Reset to company defaults</button>
        </details></div>`;
    },
    refresh(root, doc) {
      const r = C.compute(doc);
      r.labour.forEach((x, i) => { const el = root.querySelector(`[data-out="labour.${i}"]`); if (el) el.textContent = m(x.totalC); });
      r.materials.forEach((x, i) => { const el = root.querySelector(`[data-out="materials.${i}"]`); if (el) el.textContent = m(x.totalC); });
      r.equipment.forEach((x, i) => { const el = root.querySelector(`[data-out="equipment.${i}"]`); if (el) el.textContent = m(x.totalC); });
      root.querySelectorAll('[data-tot]').forEach((el) => { el.textContent = m(r.t[el.dataset.tot] || 0); });
      const ex = root.querySelector('[data-explain]');
      if (ex) ex.innerHTML = C.explain(doc).map(([k, how, v], i) => `<tr class="${[7, 10, 12].includes(i) ? 'sub' : ''} ${i === 12 ? 'grand' : ''}"><td><span>${e(k)}</span><small>${e(how)}</small></td><td class="r">${m(v)}</td></tr>`).join('');
      return r;
    },
    bind(root, doc, onChange, rerender) {
      const r = S.settings.rates;
      root.addEventListener('input', (ev) => {
        const el = ev.target;
        const b = el.dataset && el.dataset.bind;
        if (!b) return;
        let v = el.value;
        if (el.hasAttribute('data-num')) v = v === '' ? '' : U.num(v);
        if (el.type === 'checkbox') v = el.checked;
        UI.setPath(doc, b, v);
        Lines.refresh(root, doc);
        onChange(b);
      });
      root.addEventListener('change', (ev) => {
        const el = ev.target, b = el.dataset && el.dataset.bind;
        if (!b) return;
        if (el.tagName === 'SELECT') { UI.setPath(doc, b, el.value); Lines.refresh(root, doc); onChange(b); }
        let mt;
        if ((mt = b.match(/^labour\.(\d+)\.classification$/))) {
          const cls = r.labourClasses.find((c) => c.name.toLowerCase() === el.value.trim().toLowerCase());
          if (cls) { doc.labour[+mt[1]].rate = cls.rate; const ri = root.querySelector(`[data-bind="labour.${mt[1]}.rate"]`); if (ri) ri.value = cls.rate; Lines.refresh(root, doc); onChange(b); }
        }
        if ((mt = b.match(/^equipment\.(\d+)\.desc$/))) {
          const eq = r.equipment.find((c) => c.name.toLowerCase() === el.value.trim().toLowerCase());
          if (eq) { doc.equipment[+mt[1]].rate = eq.rate; const ri = root.querySelector(`[data-bind="equipment.${mt[1]}.rate"]`); if (ri) ri.value = eq.rate; Lines.refresh(root, doc); onChange(b); }
        }
      });
      root.addEventListener('click', (ev) => {
        const add = ev.target.closest('[data-add]');
        const del = ev.target.closest('[data-rm]');
        const rc = ev.target.closest('[data-reset-calc]');
        if (add) {
          const k = add.dataset.add;
          const last = (doc[k] || [])[doc[k].length - 1];
          if (k === 'labour') { const cls = r.labourClasses[0] || { name: '', rate: 0 }; doc.labour.push({ employee: '', classification: last ? last.classification : cls.name, workers: 1, reg: 0, ot: 0, dt: 0, rate: last ? last.rate : cls.rate }); }
          if (k === 'materials') doc.materials.push({ desc: '', qty: 1, unit: 'ea', unitPrice: 0, markupPct: U.num(r.materialMarkupPct) });
          if (k === 'equipment') { const eq = r.equipment[0] || { name: '', rate: 0 }; doc.equipment.push({ desc: eq.name, qty: 1, hours: 0, rate: eq.rate }); }
          rerender(k);
          onChange(k);
        }
        if (del) {
          const [k, i] = del.dataset.rm.split('.');
          doc[k].splice(+i, 1);
          rerender(k);
          onChange(k);
        }
        if (rc) { doc.calc = Store.calcFromSettings(); rerender('calc'); onChange('calc'); }
      });
    },
    validate(doc) {
      const errs = [];
      const neg = (v) => U.num(v) < 0;
      (doc.labour || []).forEach((l, i) => {
        if ([l.workers, l.reg, l.ot, l.dt, l.rate].some(neg)) errs.push(`Labor line ${i + 1} has a negative value.`);
        if (U.num(l.reg) + U.num(l.ot) + U.num(l.dt) > 24) errs.push(`Labor line ${i + 1}: more than 24 hours per worker in one entry. Check the hours.`);
        if ((U.num(l.reg) || U.num(l.ot) || U.num(l.dt)) && !U.num(l.rate)) errs.push(`Labor line ${i + 1} has hours but no hourly rate.`);
      });
      (doc.materials || []).forEach((x, i) => {
        if ([x.qty, x.unitPrice, x.markupPct].some(neg)) errs.push(`Material line ${i + 1} has a negative value.`);
        if (!String(x.desc || '').trim() && (U.num(x.qty) * U.num(x.unitPrice))) errs.push(`Material line ${i + 1} needs a description.`);
      });
      (doc.equipment || []).forEach((x, i) => { if ([x.qty, x.hours, x.rate].some(neg)) errs.push(`Equipment line ${i + 1} has a negative value.`); });
      for (const k of ['freight', 'rental', 'disposal', 'other']) if (neg(doc.extras[k])) errs.push('Additional costs cannot be negative.');
      const c = doc.calc || {};
      for (const k of ['otMult', 'dtMult', 'overheadPct', 'profitPct', 'taxPct']) if (neg(c[k])) errs.push('Pricing settings cannot be negative.');
      return errs;
    },
  });

  /* =================== attachments =================== */
  const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'];
  const DOC_EXT = /\.(pdf|docx?|xlsx?|csv|txt|jpe?g|png|webp|heic|msg|eml|dwg)$/i;
  const BLOCKED = /\.(html?|svg|js|mjs|exe|bat|cmd|com|scr|ps1|vbs|jar|msi|sh|php|hta)$/i;
  SP.Attach = {
    html(files, locked) {
      const photos = files.filter((f) => f.kind === 'photo'), docs = files.filter((f) => f.kind !== 'photo');
      return `<div class="thumbs">${photos.map((f) => `<figure class="thumb"><img src="${e(f.data)}" alt="${e(f.name)}" loading="lazy"><figcaption>${e(f.name)}</figcaption>${locked ? '' : `<button type="button" class="icon-btn" data-del-file="${e(f.id)}" aria-label="Remove photo">${UI.icon('x')}</button>`}</figure>`).join('')}</div>
        ${docs.length ? `<ul class="files">${docs.map((f) => `<li>${UI.icon('clip')}<button type="button" class="linkbtn" data-open-file="${e(f.id)}">${e(f.name)}</button><span class="muted small">${(f.size / 1024).toFixed(0)} KB</span>${locked ? '' : `<button type="button" class="icon-btn" data-del-file="${e(f.id)}" aria-label="Remove file">${UI.icon('x')}</button>`}</li>`).join('')}</ul>` : ''}
        ${!files.length ? '<p class="muted small">No photos or documents yet.</p>' : ''}`;
    },
    async add(owner, fileList, kind) {
      let added = 0;
      for (const f of Array.from(fileList || [])) {
        try {
          if (BLOCKED.test(f.name)) throw new Error(`${f.name}: this file type is not allowed for security reasons.`);
          if (kind === 'photo' || IMG_TYPES.includes(f.type)) {
            if (!IMG_TYPES.includes(f.type)) throw new Error(`${f.name}: unsupported image type. Use JPG or PNG.`);
            if (f.size > 40 * 1024 * 1024) throw new Error(`${f.name}: image is larger than 40 MB.`);
            const data = await U.resizeImage(f, 1600, 'image/jpeg', 0.82);
            await Store.addFile(owner, { kind: 'photo', name: f.name.replace(/\.[^.]+$/, '') + '.jpg', type: 'image/jpeg', size: Math.round(data.length * 0.75), data });
          } else {
            if (!DOC_EXT.test(f.name)) throw new Error(`${f.name}: allowed documents are PDF, Word, Excel, CSV, TXT and images.`);
            if (f.size > 10 * 1024 * 1024) throw new Error(`${f.name}: documents must be 10 MB or smaller.`);
            const data = await U.readFile(f);
            // store as a neutral binary type so it is always downloaded, never rendered by the app
            const safe = String(data).replace(/^data:[^;,]*/, 'data:application/octet-stream');
            await Store.addFile(owner, { kind: 'doc', name: f.name.slice(0, 120), type: f.type || 'application/octet-stream', size: f.size, data: safe });
          }
          added++;
        } catch (err) { UI.toast(err.message, 'err'); }
      }
      return added;
    },
    async open(id) {
      const f = (await SP.DB.get('files', id));
      if (f) U.download(f.name, U.dataURLtoBlob(f.data));
    },
  };

  /* =================== tickets list =================== */
  V.ticketTable = (list, o) => {
    o = o || {};
    if (!list.length) return `<p class="muted pad">No T&amp;M tickets${o.filtered ? ' match these filters' : ' yet'}.</p>`;
    return `<div class="table-wrap"><table class="tbl"><thead><tr>${o.select ? '<th class="w-check"><input type="checkbox" data-all aria-label="Select all"></th>' : ''}<th>Ticket</th><th>Date</th><th>Project / customer</th><th>Description</th><th>Status</th><th class="r">Total</th></tr></thead><tbody>
      ${list.map((t) => {
        const cu = Store.customerOfProject(t.projectId);
        const co = t.coId ? Store.get('cos', t.coId) : null;
        return `<tr>${o.select ? `<td class="w-check">${t.status === 'Draft' || t.status === 'Submitted' ? `<input type="checkbox" data-pick="${e(t.id)}" aria-label="Select ${e(t.number)}">` : ''}</td>` : ''}
        <td class="nowrap"><a href="#/tickets/${e(t.id)}"><b>${e(t.number)}</b></a> ${UI.sampleTag(t)}</td><td class="nowrap">${U.date(t.date)}</td>
        <td>${e(Store.projectLabel(t.projectId))}<br><span class="muted small">${e(cu ? cu.name : '')}</span></td>
        <td class="clip">${e((t.description || '').slice(0, 110)) || '<span class="muted">No description</span>'}</td>
        <td>${UI.pill(t.status)}${co ? `<br><a class="small" href="#/cos/${e(co.id)}">${e(co.number)}</a>` : ''}</td><td class="r nowrap"><b>${m(Store.ticketTotal(t))}</b></td></tr>`;
      }).join('')}</tbody></table></div>`;
  };

  function ticketFilters() {
    const q = SP.App.query;
    return { q: q.get('q') || '', project: q.get('project') || '', customer: q.get('customer') || '', status: q.get('status') || '', from: q.get('from') || '', to: q.get('to') || '', min: q.get('min') || '', max: q.get('max') || '' };
  }
  function applyTicketFilters(f) {
    const s = f.q.toLowerCase();
    return S.tickets.filter((t) => {
      const cu = Store.customerOfProject(t.projectId);
      if (s && ![t.number, t.description, t.location, t.requestedBy, t.preparedBy, Store.projectLabel(t.projectId), cu && cu.name].join(' ').toLowerCase().includes(s)) return false;
      if (f.project && t.projectId !== f.project) return false;
      if (f.customer && (!cu || cu.id !== f.customer)) return false;
      if (f.status === 'pending' ? !(t.status === 'Draft' || t.status === 'Submitted') : f.status && t.status !== f.status) return false;
      if (f.from && t.date < f.from) return false;
      if (f.to && t.date > f.to) return false;
      const tot = Store.ticketTotal(t);
      if (f.min !== '' && tot < U.toCents(f.min)) return false;
      if (f.max !== '' && tot > U.toCents(f.max)) return false;
      return true;
    }).sort((a, b) => (a.date === b.date ? (a.number < b.number ? 1 : -1) : a.date < b.date ? 1 : -1));
  }
  SP.filterBar = (f, extra) => `<form class="filters" id="filters">
      <div class="search-in grow">${UI.icon('search')}<input type="search" name="q" placeholder="Search number, description, project, customer…" value="${e(f.q)}"></div>
      <select name="project" class="sel"><option value="">All projects</option>${S.projects.map((p) => `<option value="${e(p.id)}" ${p.id === f.project ? 'selected' : ''}>${e(p.number ? p.number + ' · ' : '')}${e(p.name)}</option>`).join('')}</select>
      <select name="customer" class="sel"><option value="">All customers</option>${S.customers.map((c) => `<option value="${e(c.id)}" ${c.id === f.customer ? 'selected' : ''}>${e(c.name)}</option>`).join('')}</select>
      ${extra || ''}
      <label class="mini">From<input type="date" name="from" value="${e(f.from)}"></label>
      <label class="mini">To<input type="date" name="to" value="${e(f.to)}"></label>
      <label class="mini">Min ${U.currencySymbol()}<input type="number" name="min" min="0" step="any" value="${e(f.min)}"></label>
      <label class="mini">Max ${U.currencySymbol()}<input type="number" name="max" min="0" step="any" value="${e(f.max)}"></label>
      <button type="button" class="btn sm ghost" id="f-clear">Clear</button>
    </form>`;
  SP.bindFilterBar = (root, base) => {
    const form = root.querySelector('#filters');
    const apply = () => {
      const p = new URLSearchParams();
      for (const [k, v] of new FormData(form)) if (v) p.set(k, v);
      const qs = p.toString();
      const active = document.activeElement && document.activeElement.name;
      history.replaceState(null, '', base + (qs ? '?' + qs : ''));
      SP.App.route().then(() => {
        if (active) { const el = document.querySelector(`#filters [name="${active}"]`); if (el) { el.focus(); if (el.type === 'search') el.setSelectionRange(el.value.length, el.value.length); } }
      });
    };
    form.addEventListener('change', (ev) => { if (ev.target.name !== 'q') apply(); });
    form.querySelector('[name=q]').addEventListener('input', U.debounce(apply, 300));
    form.onsubmit = (ev) => { ev.preventDefault(); apply(); };
    root.querySelector('#f-clear').onclick = () => { history.replaceState(null, '', base); SP.App.route(); };
  };

  V.tickets = () => {
    const f = ticketFilters();
    const list = applyTicketFilters(f);
    const total = list.reduce((s, t) => s + Store.ticketTotal(t), 0);
    const statusSel = `<select name="status" class="sel"><option value="">All statuses</option><option value="pending" ${f.status === 'pending' ? 'selected' : ''}>Pending (not on a CO)</option>${Store.TICKET_STATUSES.map((s) => `<option ${s === f.status ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
    return {
      title: 'T&M Tickets',
      html: `<div class="page-h"><div><h1>T&amp;M Tickets</h1><p class="muted">Field records of extra labor, material and equipment. Select pending tickets to bundle them into a change order.</p></div>
        <div class="page-actions"><a class="btn" href="#/doc/blank-ticket">${UI.icon('print')} Blank field form</a><button class="btn" id="t-csv">${UI.icon('download')} Export</button><a class="btn primary" href="#/tickets/new">${UI.icon('plus')} New T&amp;M ticket</a></div></div>
        <div class="card">${SP.filterBar(f, statusSel)}
          <div class="list-sum"><span>${list.length} ticket${list.length === 1 ? '' : 's'} · <b>${m(total)}</b></span><button class="btn sm primary" id="t-bundle" disabled>${UI.icon('convert')} Create change order from selected</button></div>
          ${V.ticketTable(list, { select: true, filtered: S.tickets.length > 0 })}</div>`,
      mount(root) {
        SP.bindFilterBar(root, '#/tickets');
        const picks = () => [...root.querySelectorAll('[data-pick]:checked')].map((x) => x.dataset.pick);
        const btn = root.querySelector('#t-bundle');
        const upd = () => { const n = picks().length; btn.disabled = !n; btn.innerHTML = UI.icon('convert') + (n ? ` Create change order from ${n} ticket${n > 1 ? 's' : ''}` : ' Create change order from selected'); };
        root.querySelectorAll('[data-pick]').forEach((x) => (x.onchange = upd));
        const all = root.querySelector('[data-all]');
        if (all) all.onchange = () => { root.querySelectorAll('[data-pick]').forEach((x) => (x.checked = all.checked)); upd(); };
        btn.onclick = () => V.convertTickets(picks());
        root.querySelector('#t-csv').onclick = () => SP.Reports.exportTickets(list);
      },
    };
  };

  V.convertTickets = async (ids) => {
    const tks = ids.map((id) => Store.get('tickets', id)).filter(Boolean);
    if (!tks.length) return;
    if (new Set(tks.map((t) => t.projectId)).size > 1) return UI.alert('Different projects', 'A change order can only include tickets from one project. Select tickets from the same project.');
    const bad = tks.filter((t) => !t.projectId);
    if (bad.length) return UI.alert('Project missing', `Ticket ${e(bad[0].number)} has no project. Open it and select a project first.`);
    const tot = tks.reduce((s, t) => s + Store.ticketTotal(t), 0);
    const ok = await UI.confirm('Create change order?', `Create a change order proposal from <b>${tks.map((t) => e(t.number)).join(', ')}</b> (${m(tot)})?<br><br>Labor, material, equipment and other costs are copied to the proposal, where you can edit the description, terms and pricing before sending.`, 'Create change order');
    if (!ok) return;
    try { const co = await Store.ticketsToCO(ids); UI.toast(`Change order ${co.number} created`); SP.App.go('#/cos/' + co.id + '/edit'); }
    catch (err) { UI.alert('Could not create change order', e(err.message)); }
  };

  /* =================== ticket editor =================== */
  V.ticketNew = (projectId) => {
    if (!S.projects.length) {
      return { title: 'New T&M Ticket', html: `<div class="card">${UI.empty('project', 'Create a project first', 'T&amp;M tickets belong to a project. Add a customer and a project, then come back.', '<button class="btn primary" id="np">Create a project</button>')}</div>`, mount(root) { root.querySelector('#np').onclick = async () => { const p = await V.editProject(); if (p) SP.App.go('#/tickets/new/' + p.id); }; } };
    }
    const t = Store.newTicket(projectId && Store.project(projectId) ? projectId : (S.projects.length === 1 ? S.projects[0].id : ''));
    return ticketEditor(t, true);
  };
  V.ticketEdit = (id) => {
    const t = Store.get('tickets', id);
    if (!t) throw new Error('T&M ticket not found. It may have been deleted.');
    return ticketEditor(U.clone(t), false);
  };

  function ticketEditor(t, isNew) {
    let saved = !isNew;
    let locked = t.status === 'Converted' || t.status === 'Void';
    const co = t.coId ? Store.get('cos', t.coId) : null;
    const projOpts = [['', '— Select project —'], ...S.projects.filter((p) => p.status !== 'Closed' || p.id === t.projectId).map((p) => [p.id, (p.number ? p.number + ' · ' : '') + p.name])];
    const reasonOpts = [['', '— Select reason —'], ...Store.REASONS.map((r) => [r, r])];
    const cust = () => Store.customerOfProject(t.projectId);

    const html = `
    <div class="page-h"><div><a class="crumb" href="#/tickets">${UI.icon('back')} T&amp;M Tickets</a>
      <h1><span id="t-title">${e(t.number)}</span> ${UI.pill(t.status)} ${UI.sampleTag(t)}</h1>
      <p class="muted" id="t-sub">${isNew ? 'New ticket – saved automatically as a draft once you start typing.' : 'Changes save automatically.'}</p></div>
      <div class="page-actions" id="t-actions"></div></div>
    ${locked ? `<div class="notice">${UI.icon('info')}<span>${t.status === 'Converted' ? `This ticket is included in change order <a href="#/cos/${e(co ? co.id : '')}">${e(co ? co.number : '')}</a>. Editing it will not change the change order.` : 'This ticket is void.'}</span><button class="btn sm" id="t-unlock">Edit anyway</button></div>` : ''}
    <div class="editor ${locked ? 'locked' : ''}" id="ed">
      <div class="ed-main">
        <div class="card"><div class="card-h"><h2>${UI.icon('ticket')} General information</h2></div>
          <div class="form-grid">
            ${UI.field('Ticket number', 'number', t.number, { bind: 'number', required: true, hint: 'Automatically generated. You can change it.' })}
            ${UI.field('Work date', 'date', t.date, { type: 'date', bind: 'date', required: true })}
            ${UI.field('Project', 'projectId', t.projectId, { type: 'select', options: projOpts, bind: 'projectId', required: true, cls: 'span2' })}
            <div class="fld span2"><label>Customer</label><div class="ro" id="t-cust">${e(cust() ? cust().name : 'Select a project')}</div></div>
            ${UI.field('Work location', 'location', t.location, { bind: 'location', placeholder: 'Building / floor / room / grid lines', cls: 'span2' })}
            ${UI.field('Description of work performed', 'description', t.description, { type: 'textarea', rows: 4, bind: 'description', required: true, cls: 'span2', placeholder: 'What was done, where and why it is extra work' })}
            ${UI.field('Reason for additional work', 'reason', t.reason, { type: 'select', options: reasonOpts, bind: 'reason' })}
            ${UI.field('Reason details', 'reasonDetail', t.reasonDetail, { bind: 'reasonDetail', placeholder: 'e.g. ASI-04, RFI #22, field directive' })}
            ${UI.field('Original contract scope reference (optional)', 'scopeRef', t.scopeRef, { bind: 'scopeRef', placeholder: 'Drawing / spec section', cls: 'span2' })}
            ${UI.field('Requested by', 'requestedBy', t.requestedBy, { bind: 'requestedBy', placeholder: 'Name & company' })}
            ${UI.field('Prepared by', 'preparedBy', t.preparedBy, { bind: 'preparedBy' })}
            ${UI.field('Weather conditions (optional)', 'weather', t.weather, { bind: 'weather', cls: 'span2' })}
          </div></div>
        <div id="lines">${Lines.html(t)}</div>
        <div class="card"><div class="card-h"><h2>${UI.icon('camera')} Photos, documents &amp; notes</h2></div>
          <div class="att-actions">
            <label class="btn sm">${UI.icon('camera')} Add photos<input type="file" accept="image/*" capture="environment" multiple hidden id="t-photo"></label>
            <label class="btn sm">${UI.icon('clip')} Add documents<input type="file" multiple hidden id="t-doc" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.heic,.msg,.eml"></label>
          </div>
          <div id="t-files"></div>
          ${UI.field('Notes', 'notes', t.notes, { type: 'textarea', rows: 3, bind: 'notes', placeholder: 'Delays, access issues, instructions received…' })}
        </div>
        <div class="card"><div class="card-h"><h2>${UI.icon('sign')} Acknowledgement &amp; signatures</h2></div>
          <p class="muted small">${e(S.settings.docs.tmAck)}</p>
          ${UI.field('Customer acknowledges the work listed on this ticket', 'ackc', t.ack.checked, { type: 'checkbox', bind: 'ack.checked' })}
          <div class="sig-grid">
            <div class="sig-card"><h3>Customer representative</h3>
              ${UI.field('Name', 'ackname', t.ack.name, { bind: 'ack.name' })}${UI.field('Title / company', 'acktitle', t.ack.title, { bind: 'ack.title' })}${UI.field('Date', 'ackdate', t.ack.date, { type: 'date', bind: 'ack.date' })}
              <div class="sig-img" id="sig-ack">${t.ack.sig ? `<img src="${e(t.ack.sig)}" alt="Customer signature">` : '<span class="muted small">Not signed</span>'}</div>
              <div class="row-btns"><button type="button" class="btn sm" data-sign="ack">${UI.icon('sign')} ${t.ack.sig ? 'Re-sign' : 'Sign'}</button>${t.ack.sig ? '<button type="button" class="btn sm ghost" data-unsign="ack">Clear</button>' : ''}</div></div>
            <div class="sig-card"><h3>Supervisor</h3>
              ${UI.field('Name', 'supname', t.supSig.name, { bind: 'supSig.name' })}${UI.field('Date', 'supdate', t.supSig.date, { type: 'date', bind: 'supSig.date' })}
              <div class="sig-img" id="sig-sup">${t.supSig.sig ? `<img src="${e(t.supSig.sig)}" alt="Supervisor signature">` : '<span class="muted small">Not signed</span>'}</div>
              <div class="row-btns"><button type="button" class="btn sm" data-sign="supSig">${UI.icon('sign')} ${t.supSig.sig ? 'Re-sign' : 'Sign'}</button>${t.supSig.sig ? '<button type="button" class="btn sm ghost" data-unsign="supSig">Clear</button>' : ''}</div></div>
          </div></div>
      </div>
      <aside class="ed-side" id="totals">${Lines.totalsHtml(t)}</aside>
    </div>
    <div class="mbar only-m"><div><span>Ticket total</span><b data-tot="grandC"></b></div><button type="button" class="btn sm" data-goto-totals>Details</button></div>`;

    return {
      title: t.number,
      html,
      async mount(root) {
        const ed = root.querySelector('#ed');
        const setDisabled = () => ed.querySelectorAll('input,select,textarea,button').forEach((x) => { x.disabled = locked; });
        const save = async () => {
          const errs = Lines.validate(t);
          if (errs.length) { SP.App.setSaveState('error'); root.querySelector('#t-sub').innerHTML = `<span class="err-text">${UI.icon('alert')} Not saved: ${e(errs[0])}</span>`; return; }
          if (!String(t.number).trim()) { root.querySelector('#t-sub').innerHTML = `<span class="err-text">${UI.icon('alert')} Ticket number is required.</span>`; return; }
          if (Store.numberTaken('tm', t.number, t.id)) { root.querySelector('#t-sub').innerHTML = `<span class="err-text">${UI.icon('alert')} Ticket number ${e(t.number)} is already used.</span>`; return; }
          if (t.date && !U.validDate(t.date)) return;
          SP.App.setSaveState('saving');
          try {
            await Store.save('tickets', U.clone(t));
            if (!saved) {
              saved = true;
              await Store.consumeNumber('tm', t.number);
              await Store.log(`T&M ticket ${t.number} created`, '#/tickets/' + t.id, t.sample);
              history.replaceState(null, '', '#/tickets/' + t.id);
              renderActions();
            }
            SP.App.setSaveState('ok');
            root.querySelector('#t-sub').textContent = 'Saved ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + ' · changes save automatically';
          } catch (err) { /* toast already shown */ }
        };
        const autosave = U.debounce(save, 500);
        SP.App.onLeave(() => { if (pending) autosave.flush(); });
        let pending = false;
        const changed = (b) => {
          pending = true;
          if (b === 'projectId') root.querySelector('#t-cust').textContent = cust() ? cust().name : 'Select a project';
          if (b === 'number') root.querySelector('#t-title').textContent = t.number;
          autosave(); setTimeout(() => { pending = false; }, 600);
        };
        const rerender = (k) => {
          if (k === 'calc') root.querySelector('#totals').innerHTML = Lines.totalsHtml(t);
          else root.querySelector('#lines').innerHTML = Lines.html(t);
          Lines.refresh(root, t);
          setDisabled();
        };
        Lines.bind(ed, t, changed, rerender);
        Lines.refresh(root, t);

        const renderFiles = async () => {
          const files = saved ? await Store.filesFor(t.id) : [];
          root.querySelector('#t-files').innerHTML = SP.Attach.html(files, locked);
          root.querySelectorAll('[data-del-file]').forEach((b) => (b.onclick = async () => {
            if (!(await UI.confirm('Remove attachment?', 'Remove this file from the ticket?', 'Remove', true))) return;
            await Store.removeFile(b.dataset.delFile); renderFiles();
          }));
          root.querySelectorAll('[data-open-file]').forEach((b) => (b.onclick = () => SP.Attach.open(b.dataset.openFile)));
        };
        const addFiles = async (input, kind) => {
          if (!saved) await save();
          if (!saved) { UI.toast('Fix the highlighted problem first, then add files.', 'err'); input.value = ''; return; }
          SP.App.setSaveState('saving');
          const n = await SP.Attach.add(t.id, input.files, kind);
          input.value = '';
          SP.App.setSaveState('ok');
          if (n) UI.toast(`${n} file${n > 1 ? 's' : ''} added`);
          renderFiles();
        };
        root.querySelector('#t-photo').onchange = (ev) => addFiles(ev.target, 'photo');
        root.querySelector('#t-doc').onchange = (ev) => addFiles(ev.target, 'doc');
        renderFiles();

        ed.addEventListener('click', async (ev) => {
          const s = ev.target.closest('[data-sign]'), un = ev.target.closest('[data-unsign]');
          if (s) {
            const k = s.dataset.sign;
            const img = await UI.signaturePad(k === 'ack' ? 'Customer signature' : 'Supervisor signature');
            if (img) {
              t[k].sig = img;
              if (!t[k].date) t[k].date = U.today();
              if (k === 'ack') t.ack.checked = true;
              pending = false; await save();
              SP.App.route();
            }
          }
          if (un) { t[un.dataset.unsign].sig = ''; pending = false; await save(); SP.App.route(); }
        });

        const renderActions = () => {
          const a = root.querySelector('#t-actions');
          if (!saved) { a.innerHTML = `<span class="muted small">Draft not saved yet</span>`; return; }
          a.innerHTML = `
            <a class="btn" href="#/doc/ticket/${e(t.id)}">${UI.icon('print')} PDF</a>
            ${t.status === 'Draft' ? `<button class="btn" id="t-submit">${UI.icon('check')} Mark submitted</button>` : ''}
            ${t.status === 'Draft' || t.status === 'Submitted' ? `<button class="btn primary" id="t-co">${UI.icon('convert')} Create change order</button>` : ''}
            <div class="menu"><button class="btn icon-only" id="t-more" aria-label="More actions">${UI.icon('more')}</button>
              <div class="menu-pop" hidden>
                <button data-act="dup">${UI.icon('copy')} Duplicate ticket</button>
                ${t.status === 'Submitted' ? `<button data-act="draft">${UI.icon('edit')} Return to draft</button>` : ''}
                ${t.status !== 'Void' && t.status !== 'Converted' ? `<button data-act="void">${UI.icon('x')} Void ticket</button>` : ''}
                ${t.status === 'Void' ? `<button data-act="draft">${UI.icon('edit')} Restore as draft</button>` : ''}
                <button data-act="del" class="danger">${UI.icon('trash')} Delete ticket</button>
              </div></div>`;
          const more = a.querySelector('#t-more'), pop = a.querySelector('.menu-pop');
          more.onclick = (ev) => { ev.stopPropagation(); pop.hidden = !pop.hidden; };
          document.addEventListener('click', () => { pop.hidden = true; }, { once: true });
          const sub = a.querySelector('#t-submit');
          if (sub) sub.onclick = async () => {
            autosave.flush();
            const errs = [];
            if (!t.projectId) errs.push('Select a project.');
            if (!U.validDate(t.date)) errs.push('Enter the work date.');
            if (!String(t.description).trim()) errs.push('Describe the work performed.');
            const r = C.compute(t);
            if (!r.t.grandC) errs.push('Add at least one labor, material, equipment or cost line.');
            if (errs.length) return UI.alert('Ticket is not complete', '<ul>' + errs.map((x) => `<li>${e(x)}</li>`).join('') + '</ul>');
            if (!t.ack.sig && !(await UI.confirm('No customer signature', 'This ticket has no customer signature. Mark it as submitted anyway?', 'Mark submitted'))) return;
            t.status = 'Submitted'; await save(); await Store.log(`T&M ticket ${t.number} marked submitted`, '#/tickets/' + t.id, t.sample);
            UI.toast('Ticket marked as submitted'); SP.App.route();
          };
          const conv = a.querySelector('#t-co');
          if (conv) conv.onclick = async () => {
            autosave.flush();
            if (!t.projectId) return UI.alert('Project missing', 'Select a project first.');
            const others = S.tickets.filter((x) => x.id !== t.id && x.projectId === t.projectId && (x.status === 'Draft' || x.status === 'Submitted'));
            if (!others.length) return V.convertTickets([t.id]);
            const pick = await UI.modal({
              title: 'Include other pending tickets?', wide: true,
              body: `<p>Other pending T&amp;M tickets on this project can be added to the same change order.</p><div class="pick-list">${others.map((x) => `<label class="check"><input type="checkbox" value="${e(x.id)}"><span><b>${e(x.number)}</b> ${U.date(x.date)} – ${e((x.description || '').slice(0, 80))} <b>${m(Store.ticketTotal(x))}</b></span></label>`).join('')}</div>`,
              actions: [{ label: 'Cancel', value: null }, { label: 'Continue', kind: 'primary', handler: (ctx) => [t.id, ...[...ctx.el.querySelectorAll('input:checked')].map((x) => x.value)] }],
            });
            if (pick) V.convertTickets(pick);
          };
          a.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
            const act = b.dataset.act;
            autosave.flush();
            if (act === 'dup') {
              const n = Store.newTicket(t.projectId);
              Object.assign(n, U.clone(t), { id: n.id, number: n.number, date: U.today(), status: 'Draft', coId: '', sample: false, ack: n.ack, supSig: n.supSig, created: '', updated: '' });
              await Store.save('tickets', n); await Store.consumeNumber('tm', n.number);
              await Store.log(`T&M ticket ${n.number} created (copy of ${t.number})`, '#/tickets/' + n.id);
              UI.toast(`Copied to ${n.number}`); SP.App.go('#/tickets/' + n.id);
            }
            if (act === 'draft') { t.status = 'Draft'; await save(); SP.App.route(); }
            if (act === 'void') { if (await UI.confirm('Void ticket?', 'A void ticket stays on record but is excluded from pending totals.', 'Void ticket', true)) { t.status = 'Void'; await save(); await Store.log(`T&M ticket ${t.number} voided`, '#/tickets/' + t.id, t.sample); SP.App.route(); } }
            if (act === 'del') {
              if (await UI.confirm('Delete ticket?', `Delete <b>${e(t.number)}</b> with its photos and signatures? This cannot be undone.${t.coId ? '<br><br>It will be unlinked from its change order (the change order keeps its copied prices).' : ''}`, 'Delete', true)) {
                pending = false; await Store.deleteTicket(t.id); UI.toast('Ticket deleted'); SP.App.go('#/tickets');
              }
            }
          }));
        };
        renderActions();
        const ul = root.querySelector('#t-unlock');
        if (ul) ul.onclick = () => { locked = false; ed.classList.remove('locked'); setDisabled(); ul.closest('.notice').remove(); renderFiles(); };
        setDisabled();
      },
    };
  }
})(window.SP);
