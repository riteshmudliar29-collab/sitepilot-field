/* SITEPILOT ChangeOrder - UI kit: icons, modal, toast, form helpers, charts, signature pad */
'use strict';
(function (SP) {
  const U = SP.U, e = U.esc;
  const UI = (SP.UI = {});

  const P = {
    dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    ticket: '<path d="M4 4h16v5a3 3 0 0 0 0 6v5H4v-5a3 3 0 0 0 0-6z"/><path d="M9 9h6M9 13h6"/>',
    co: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    project: '<path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-7h6v7"/>',
    customer: '<circle cx="9" cy="8" r="4"/><path d="M1 21a8 8 0 0 1 16 0M17 4a4 4 0 0 1 0 8M23 21a8 8 0 0 0-5-7.4"/>',
    report: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    data: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    clip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    convert: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    dollar: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    sign: '<path d="M3 17c3-3 5-9 7-9s-1 9 1 9 3-4 4-4 1 3 3 3 3-1 3-1M3 21h18"/>',
  };
  UI.icon = (name, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  UI.logo = (light) => `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="${light ? '#fff' : '#0B1F3A'}"/><path d="M12 27 20 11l8 16" stroke="${light ? '#0B1F3A' : '#fff'}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="24" r="3" fill="#3B82F6"/></svg>`;

  /* ---------- status pills ---------- */
  const STATUS_CLASS = {
    Draft: 'gray', Submitted: 'blue', 'Under Review': 'violet', Approved: 'green', Rejected: 'red', 'Revision Requested': 'amber',
    'Work in Progress': 'teal', Completed: 'teal', Invoiced: 'indigo', Paid: 'green-solid', Cancelled: 'gray-dark', Converted: 'indigo', Void: 'gray-dark',
    Unbilled: 'amber', Unpaid: 'red', 'Partially paid': 'amber', 'Not billable': 'gray', Active: 'green', Bidding: 'blue', 'On Hold': 'amber', Closed: 'gray-dark',
  };
  UI.pill = (status) => `<span class="pill pill-${STATUS_CLASS[status] || 'gray'}">${e(status)}</span>`;
  UI.sampleTag = (o) => (o && o.sample ? '<span class="tag-sample" title="Sample data">SAMPLE</span>' : '');

  /* ---------- toast ---------- */
  UI.toast = (msg, kind) => {
    let wrap = document.getElementById('toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toasts'; document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || 'ok');
    t.setAttribute('role', 'status');
    t.innerHTML = UI.icon(kind === 'err' ? 'alert' : 'check') + '<span>' + e(msg) + '</span>';
    wrap.appendChild(t);
    setTimeout(() => t.classList.add('out'), kind === 'err' ? 5200 : 2600);
    setTimeout(() => t.remove(), kind === 'err' ? 5600 : 3000);
  };

  /* ---------- modal ---------- */
  UI.modal = ({ title, body, actions, wide, onMount }) => new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'modal-ov';
    ov.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${e(title)}">
      <div class="modal-h"><h2>${e(title)}</h2><button class="icon-btn" data-x aria-label="Close">${UI.icon('x')}</button></div>
      <div class="modal-b">${body}</div>
      <div class="modal-err" hidden></div>
      <div class="modal-f">${(actions || [{ label: 'Close', value: null }]).map((a, i) => `<button class="btn ${a.kind || (i === (actions || []).length - 1 ? 'primary' : '')}" data-i="${i}">${e(a.label)}</button>`).join('')}</div>
    </div>`;
    document.body.appendChild(ov);
    document.body.classList.add('modal-open');
    const box = ov.querySelector('.modal');
    const errEl = ov.querySelector('.modal-err');
    const close = (v) => { ov.remove(); if (!document.querySelector('.modal-ov')) document.body.classList.remove('modal-open'); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (ev) => { if (ev.key === 'Escape') close(null); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('mousedown', (ev) => { if (ev.target === ov) close(null); });
    ov.querySelector('[data-x]').onclick = () => close(null);
    const ctx = { el: box, close, error: (msg) => { errEl.hidden = !msg; errEl.textContent = msg || ''; } };
    ov.querySelectorAll('.modal-f [data-i]').forEach((b) => {
      b.onclick = async () => {
        const a = actions[+b.dataset.i];
        if (a.handler) {
          b.disabled = true;
          try { const v = await a.handler(ctx); if (v !== false) close(v === undefined ? a.value : v); }
          catch (err) { ctx.error(err.message || String(err)); }
          finally { b.disabled = false; }
        } else close(a.value);
      };
    });
    if (onMount) onMount(ctx);
    const f = box.querySelector('input:not([type=hidden]):not([readonly]),select,textarea');
    if (f) setTimeout(() => f.focus(), 30);
  });
  UI.confirm = (title, text, okLabel, danger) => UI.modal({
    title, body: `<p>${text}</p>`,
    actions: [{ label: 'Cancel', value: false }, { label: okLabel || 'OK', value: true, kind: danger ? 'danger' : 'primary' }],
  });
  UI.alert = (title, text) => UI.modal({ title, body: `<p>${text}</p>`, actions: [{ label: 'OK', value: true, kind: 'primary' }] });

  /* ---------- form helpers ---------- */
  UI.field = (label, name, value, o) => {
    o = o || {};
    const id = 'f_' + name.replace(/[^\w]/g, '_') + (o.idSuffix || '');
    const attrs = `id="${id}" name="${e(name)}" ${o.bind ? `data-bind="${e(o.bind)}"` : ''} ${o.required ? 'required' : ''} ${o.placeholder ? `placeholder="${e(o.placeholder)}"` : ''} ${o.readonly ? 'readonly' : ''} ${o.attrs || ''}`;
    let input;
    if (o.type === 'textarea') input = `<textarea ${attrs} rows="${o.rows || 3}">${e(value)}</textarea>`;
    else if (o.type === 'select') input = `<select ${attrs}>${(o.options || []).map((op) => { const [v, l] = Array.isArray(op) ? op : [op, op]; return `<option value="${e(v)}" ${String(v) === String(value) ? 'selected' : ''}>${e(l)}</option>`; }).join('')}</select>`;
    else if (o.type === 'checkbox') return `<label class="check ${o.cls || ''}"><input type="checkbox" ${attrs} ${value ? 'checked' : ''}><span>${e(label)}</span></label>`;
    else input = `<input type="${o.type || 'text'}" ${o.type === 'number' ? `inputmode="decimal" step="${o.step || 'any'}" ${o.min != null ? 'min="' + o.min + '"' : ''}` : ''} ${attrs} value="${e(value == null ? '' : value)}">`;
    if (o.prefix || o.suffix) input = `<div class="affix">${o.prefix ? `<span>${e(o.prefix)}</span>` : ''}${input}${o.suffix ? `<span>${e(o.suffix)}</span>` : ''}</div>`;
    return `<div class="fld ${o.cls || ''}"><label for="${id}">${e(label)}${o.required ? ' <b class="req">*</b>' : ''}</label>${input}${o.hint ? `<small>${o.hint}</small>` : ''}</div>`;
  };
  UI.formData = (root) => {
    const out = {};
    root.querySelectorAll('[name]').forEach((el) => {
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else if (el.type === 'file') return;
      else out[el.name] = el.value;
    });
    return out;
  };
  // nested path helpers for data-bind="labour.0.rate"
  UI.getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  UI.setPath = (obj, path, val) => {
    const ks = path.split('.');
    let o = obj;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = val;
  };

  UI.empty = (icon, title, text, action) => `<div class="empty">${UI.icon(icon, 'big')}<h3>${e(title)}</h3><p>${text}</p>${action || ''}</div>`;

  /* ---------- charts (SVG) ---------- */
  UI.barChart = (data, o) => {
    // data: [{label, values:[cents...]}], o.series: [{name, color}]
    o = o || {};
    const W = 640, H = o.height || 240, pl = 64, pr = 12, pt = 16, pb = 34;
    const max = Math.max(1, ...data.flatMap((d) => d.values));
    const step = niceStep(max / 4);
    const top = Math.ceil(max / step) * step || step;
    const cw = (W - pl - pr) / Math.max(1, data.length);
    const ns = o.series.length;
    const bw = Math.min(26, (cw * 0.7) / ns);
    let g = '';
    for (let v = 0; v <= top + 1; v += step) {
      const y = pt + (H - pt - pb) * (1 - v / top);
      g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="grid"/><text x="${pl - 8}" y="${y + 4}" class="axis" text-anchor="end">${e(short(v))}</text>`;
    }
    data.forEach((d, i) => {
      const cx = pl + cw * i + cw / 2;
      d.values.forEach((v, j) => {
        const h = (H - pt - pb) * (v / top);
        const x = cx - (bw * ns) / 2 + j * bw;
        g += `<rect x="${x + 1}" y="${H - pb - h}" width="${bw - 2}" height="${Math.max(0, h)}" rx="3" fill="${o.series[j].color}"><title>${e(d.label)} – ${e(o.series[j].name)}: ${e(U.money(v))}</title></rect>`;
      });
      g += `<text x="${cx}" y="${H - pb + 18}" class="axis" text-anchor="middle">${e(d.label)}</text>`;
    });
    const legend = `<div class="legend">${o.series.map((s) => `<span><i style="background:${s.color}"></i>${e(s.name)}</span>`).join('')}</div>`;
    return `${legend}<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${e(o.label || 'chart')}">${g}</svg>`;
  };
  UI.hbars = (rows, o) => {
    // rows: [{label, value, sub}]
    o = o || {};
    const max = Math.max(1, ...rows.map((r) => r.value));
    return `<div class="hbars">${rows.map((r) => `<div class="hbar"><div class="hbar-top"><span class="hbar-l">${e(r.label)}</span><span class="hbar-v">${e(U.money(r.value))}</span></div><div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(1, (r.value / max) * 100).toFixed(1)}%;background:${o.color || 'var(--blue)'}"></div></div>${r.sub ? `<div class="hbar-sub">${r.sub}</div>` : ''}</div>`).join('')}</div>`;
  };
  UI.donut = (pct, label) => {
    const r = 42, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
    return `<svg class="donut" viewBox="0 0 110 110"><circle cx="55" cy="55" r="${r}" class="donut-bg"/><circle cx="55" cy="55" r="${r}" class="donut-fg" stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 55 55)"/><text x="55" y="58" text-anchor="middle" class="donut-t">${isFinite(pct) ? Math.round(v) + '%' : '—'}</text><text x="55" y="74" text-anchor="middle" class="donut-s">${e(label || '')}</text></svg>`;
  };
  function niceStep(x) {
    if (x <= 0) return 100;
    const p = Math.pow(10, Math.floor(Math.log10(x)));
    const n = x / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function short(cents) {
    const v = cents / 100, s = U.currencySymbol();
    if (Math.abs(v) >= 1e6) return s + (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (Math.abs(v) >= 1e3) return s + (v / 1e3).toFixed(0) + 'k';
    return s + Math.round(v);
  }

  /* ---------- signature pad ---------- */
  UI.signaturePad = (title, existing) => UI.modal({
    title,
    body: `<p class="muted small">Sign with a finger, stylus or mouse.</p><canvas class="sigpad" width="600" height="200"></canvas>`,
    actions: [{ label: 'Clear', value: undefined, kind: 'ghost', handler: (ctx) => { ctx.clear(); return false; } }, { label: 'Cancel', value: null }, {
      label: 'Use signature', kind: 'primary', handler: (ctx) => {
        if (!ctx.drawn) throw new Error('Please sign in the box first.');
        return ctx.canvas.toDataURL('image/png');
      },
    }],
    onMount(ctx) {
      const c = ctx.el.querySelector('canvas');
      const g = c.getContext('2d');
      ctx.canvas = c;
      const reset = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#cbd5e1'; g.beginPath(); g.moveTo(20, 160); g.lineTo(580, 160); g.stroke(); ctx.drawn = false; };
      ctx.clear = reset;
      reset();
      if (existing) { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, c.width, c.height); ctx.drawn = true; }; im.src = existing; }
      g.lineCap = 'round'; g.lineJoin = 'round';
      let down = false, last = null;
      const pos = (ev) => { const r = c.getBoundingClientRect(); return [((ev.clientX - r.left) * c.width) / r.width, ((ev.clientY - r.top) * c.height) / r.height]; };
      c.addEventListener('pointerdown', (ev) => { down = true; last = pos(ev); try { c.setPointerCapture(ev.pointerId); } catch (err) { /* pointer already released */ } ev.preventDefault(); });
      c.addEventListener('pointermove', (ev) => {
        if (!down) return;
        const p = pos(ev);
        g.strokeStyle = '#0B1F3A'; g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke();
        last = p; ctx.drawn = true; ev.preventDefault();
      });
      const up = () => { down = false; };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    },
  });
})(window.SP);
