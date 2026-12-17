/* SITEPILOT ChangeOrder - change orders: list, editor, detail, status workflow, payments */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, C = SP.Calc, e = U.esc, m = U.money;
  const V = (SP.V = SP.V || {});
  const Lines = SP.Lines;

  V.coTable = (list, o) => {
    o = o || {};
    if (!list.length) return `<p class="muted pad">No change orders${o.filtered ? ' match these filters' : ' yet'}.</p>`;
    return `<div class="table-wrap"><table class="tbl"><thead><tr><th>CO</th><th>Date</th><th>Title / project</th><th>Status</th><th class="r">Proposed</th><th class="r">Approved</th><th>Payment</th><th class="r">Outstanding</th></tr></thead><tbody>
    ${list.map((c) => {
      const f = Store.coFin(c);
      return `<tr><td class="nowrap"><a href="#/cos/${e(c.id)}"><b>${e(c.number)}</b></a> ${UI.sampleTag(c)}</td><td class="nowrap">${U.date(c.date)}</td>
        <td class="clip"><a href="#/cos/${e(c.id)}">${e(c.title || 'Untitled change order')}</a><br><span class="muted small">${e(Store.projectLabel(c.projectId))} · ${e((Store.customerOfProject(c.projectId) || {}).name || '')}</span></td>
        <td>${UI.pill(c.status)}</td><td class="r nowrap">${m(f.proposedC)}</td><td class="r nowrap">${f.approvedFamily ? m(f.approvedC) : '<span class="muted">—</span>'}</td>
        <td>${f.approvedFamily ? UI.pill(f.paymentStatus) : '<span class="muted small">—</span>'}</td><td class="r nowrap">${f.outstandingC ? '<b>' + m(f.outstandingC) + '</b>' : '<span class="muted">—</span>'}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  };

  function coFilters() {
    const q = SP.App.query;
    return { q: q.get('q') || '', project: q.get('project') || '', customer: q.get('customer') || '', status: q.get('status') || '', pay: q.get('pay') || '', from: q.get('from') || '', to: q.get('to') || '', min: q.get('min') || '', max: q.get('max') || '' };
  }
  SP.applyCoFilters = (f) => {
    const s = (f.q || '').toLowerCase();
    return S.cos.filter((c) => {
      const cu = Store.customerOfProject(c.projectId);
      const fin = Store.coFin(c);
      if (s && ![c.number, c.title, c.description, Store.projectLabel(c.projectId), cu && cu.name, c.invoice && c.invoice.number, c.approval && c.approval.ref, ...(c.ticketIds || []).map((id) => (Store.get('tickets', id) || {}).number)].join(' ').toLowerCase().includes(s)) return false;
      if (f.project && c.projectId !== f.project) return false;
      if (f.customer && (!cu || cu.id !== f.customer)) return false;
      if (f.status === 'approved') { if (!fin.approvedFamily) return false; }
      else if (f.status === 'pending') { if (!fin.pending) return false; }
      else if (f.status && c.status !== f.status) return false;
      if (f.pay && fin.paymentStatus !== f.pay) return false;
      if (f.from && c.date < f.from) return false;
      if (f.to && c.date > f.to) return false;
      if (f.min !== '' && f.min != null && fin.proposedC < U.toCents(f.min)) return false;
      if (f.max !== '' && f.max != null && fin.proposedC > U.toCents(f.max)) return false;
      return true;
    }).sort((a, b) => (a.date === b.date ? (a.number < b.number ? 1 : -1) : a.date < b.date ? 1 : -1));
  };

  V.cos = () => {
    const f = coFilters();
    const list = SP.applyCoFilters(f);
    const k = SP.metrics(list, []);
    const extra = `<select name="status" class="sel"><option value="">All statuses</option><option value="pending" ${f.status === 'pending' ? 'selected' : ''}>Awaiting approval</option><option value="approved" ${f.status === 'approved' ? 'selected' : ''}>All approved</option>${Store.CO_STATUSES.map((s) => `<option ${s === f.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select name="pay" class="sel"><option value="">Any payment status</option>${Store.PAYMENT_STATUSES.map((s) => `<option ${s === f.pay ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
    return {
      title: 'Change Orders',
      html: `<div class="page-h"><div><h1>Change Orders</h1><p class="muted">Proposals, approvals, invoices and payments for extra work.</p></div>
        <div class="page-actions"><a class="btn" href="#/doc/blank-co">${UI.icon('print')} Blank form</a><button class="btn" id="co-xlsx">${UI.icon('download')} Excel register</button><a class="btn primary" href="#/cos/new">${UI.icon('plus')} New change order</a></div></div>
        <div class="card">${SP.filterBar(f, extra)}
        <div class="list-sum"><span>${list.length} change order${list.length === 1 ? '' : 's'} · proposed <b>${m(list.reduce((s, c) => s + Store.coFin(c).proposedC, 0))}</b> · approved <b>${m(k.approvedC)}</b> · outstanding <b>${m(k.outstandingC)}</b></span></div>
        ${V.coTable(list, { filtered: S.cos.length > 0 })}</div>`,
      mount(root) {
        SP.bindFilterBar(root, '#/cos');
        root.querySelector('#co-xlsx').onclick = () => SP.Reports.coRegister(list, 'xlsx');
      },
    };
  };

  /* ---------- editor ---------- */
  V.coNew = (projectId) => {
    if (!S.projects.length) {
      return { title: 'New change order', html: `<div class="card">${UI.empty('project', 'Create a project first', 'Change orders belong to a project.', '<button class="btn primary" id="np">Create a project</button>')}</div>`, mount(root) { root.querySelector('#np').onclick = async () => { const p = await V.editProject(); if (p) SP.App.go('#/cos/new/' + p.id); }; } };
    }
    const c = Store.newCO(projectId && Store.project(projectId) ? projectId : (S.projects.length === 1 ? S.projects[0].id : ''));
    c.labour.push({ employee: '', classification: (S.settings.rates.labourClasses[0] || {}).name || '', workers: 1, reg: 0, ot: 0, dt: 0, rate: (S.settings.rates.labourClasses[0] || {}).rate || 0 });
    return coEditor(c, true);
  };
  V.coEdit = (id) => {
    const c = Store.get('cos', id);
    if (!c) throw new Error('Change order not found.');
    return coEditor(U.clone(c), false);
  };

  function coEditor(c, isNew) {
    let saved = !isNew;
    let locked = !['Draft', 'Revision Requested'].includes(c.status);
    const projOpts = [['', '— Select project —'], ...S.projects.filter((p) => p.status !== 'Closed' || p.id === c.projectId).map((p) => [p.id, (p.number ? p.number + ' · ' : '') + p.name])];
    const reasonOpts = [['', '— Select reason —'], ...Store.REASONS.map((r) => [r, r])];
    const cust = () => Store.customerOfProject(c.projectId);
    const tks = (c.ticketIds || []).map((id) => Store.get('tickets', id)).filter(Boolean);
    const html = `
    <div class="page-h"><div><a class="crumb" href="${saved ? '#/cos/' + e(c.id) : '#/cos'}">${UI.icon('back')} ${saved ? e(c.number) : 'Change Orders'}</a>
      <h1>${isNew ? 'New change order' : 'Edit proposal'} <span class="muted" id="co-title">${e(c.number)}</span> ${UI.pill(c.status)} ${UI.sampleTag(c)}</h1>
      <p class="muted" id="co-sub">${isNew ? 'Saved automatically as a draft once you start typing.' : 'Changes save automatically.'}</p></div>
      <div class="page-actions" id="co-actions"></div></div>
    ${locked ? `<div class="notice">${UI.icon('info')}<span>This change order is <b>${e(c.status)}</b>. The proposal was already sent, so it is locked to protect the submitted amount.</span><button class="btn sm" id="co-unlock">Edit anyway</button></div>` : ''}
    <div class="editor ${locked ? 'locked' : ''}" id="ed">
      <div class="ed-main">
        <div class="card"><div class="card-h"><h2>${UI.icon('co')} Proposal details</h2></div>
          <div class="form-grid">
            ${UI.field('Change order number', 'number', c.number, { bind: 'number', required: true })}
            ${UI.field('Date', 'date', c.date, { type: 'date', bind: 'date', required: true })}
            ${UI.field('Project', 'projectId', c.projectId, { type: 'select', options: projOpts, bind: 'projectId', required: true, cls: 'span2' })}
            <div class="fld span2"><label>Customer</label><div class="ro" id="co-cust">${e(cust() ? cust().name : 'Select a project')}</div></div>
            ${UI.field('Title', 'title', c.title, { bind: 'title', required: true, cls: 'span2', placeholder: 'Short title, e.g. Add receptacles in exam rooms per ASI-04' })}
            ${UI.field('Description of additional work', 'description', c.description, { type: 'textarea', rows: 5, bind: 'description', cls: 'span2' })}
            ${UI.field('Reason for change', 'reason', c.reason, { type: 'select', options: reasonOpts, bind: 'reason' })}
            ${UI.field('Reason details', 'reasonDetail', c.reasonDetail, { bind: 'reasonDetail' })}
            ${UI.field('Schedule impact (working days)', 'scheduleDays', c.scheduleDays, { type: 'number', bind: 'scheduleDays', attrs: 'data-num min="0"' })}
            ${UI.field('Schedule notes', 'scheduleNote', c.scheduleNote, { bind: 'scheduleNote' })}
          </div>
          ${tks.length ? `<p class="small">Based on T&amp;M ticket${tks.length > 1 ? 's' : ''}: ${tks.map((t) => `<a href="#/tickets/${e(t.id)}">${e(t.number)}</a> (${m(Store.ticketTotal(t))})`).join(', ')}</p>` : ''}
        </div>
        <div id="lines">${Lines.html(c)}</div>
        <div class="card"><div class="card-h"><h2>${UI.icon('flag')} Terms</h2><span class="muted small">One item per line. Defaults come from Settings → Documents.</span></div>
          <div class="form-grid">
            ${UI.field('Exclusions', 'exclusions', c.exclusions, { type: 'textarea', rows: 4, bind: 'exclusions' })}
            ${UI.field('Assumptions & qualifications', 'assumptions', c.assumptions, { type: 'textarea', rows: 4, bind: 'assumptions' })}
            ${UI.field('Payment terms', 'paymentTerms', c.paymentTerms, { type: 'textarea', rows: 3, bind: 'paymentTerms' })}
            ${UI.field('Proposal valid for (days)', 'validityDays', c.validityDays, { type: 'number', bind: 'validityDays', attrs: 'data-num min="1"' })}
            ${UI.field('Notes printed on proposal', 'notes', c.notes, { type: 'textarea', rows: 2, bind: 'notes', cls: 'span2' })}
          </div></div>
      </div>
      <aside class="ed-side" id="totals">${Lines.totalsHtml(c)}</aside>
    </div>
    <div class="mbar only-m"><div><span>Proposal total</span><b data-tot="grandC"></b></div><button type="button" class="btn sm" data-goto-totals>Details</button></div>`;

    return {
      title: (isNew ? 'New ' : '') + c.number,
      html,
      mount(root) {
        const ed = root.querySelector('#ed');
        const sub = root.querySelector('#co-sub');
        const setDisabled = () => ed.querySelectorAll('input,select,textarea,button').forEach((x) => { x.disabled = locked; });
        let pending = false;
        const save = async () => {
          const errs = Lines.validate(c);
          if (!String(c.number).trim()) errs.unshift('Change order number is required.');
          if (Store.numberTaken('co', c.number, c.id)) errs.unshift(`Change order number ${c.number} is already used.`);
          if (U.num(c.scheduleDays) < 0) errs.push('Schedule impact cannot be negative.');
          if (errs.length) { SP.App.setSaveState('error'); sub.innerHTML = `<span class="err-text">${UI.icon('alert')} Not saved: ${e(errs[0])}</span>`; return; }
          if (c.date && !U.validDate(c.date)) return;
          SP.App.setSaveState('saving');
          try {
            const stored = Store.get('cos', c.id);
            // never overwrite workflow fields from a stale editor copy
            if (stored) for (const k of ['status', 'history', 'submission', 'approval', 'rejection', 'invoice', 'payments']) c[k] = U.clone(stored[k]);
            await Store.save('cos', U.clone(c));
            if (!saved) {
              saved = true;
              await Store.consumeNumber('co', c.number);
              await Store.log(`Change order ${c.number} created`, '#/cos/' + c.id, c.sample);
              history.replaceState(null, '', '#/cos/' + c.id + '/edit');
              renderActions();
            }
            SP.App.setSaveState('ok');
            sub.textContent = 'Saved ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + ' · changes save automatically';
          } catch (err) { /* toast shown */ }
        };
        const autosave = U.debounce(save, 500);
        SP.App.onLeave(() => { if (pending) return autosave.flush(); });
        const changed = (b) => {
          pending = true;
          if (b === 'projectId') root.querySelector('#co-cust').textContent = cust() ? cust().name : 'Select a project';
          if (b === 'number') root.querySelector('#co-title').textContent = c.number;
          autosave(); setTimeout(() => { pending = false; }, 600);
        };
        const rerender = (k) => {
          if (k === 'calc') root.querySelector('#totals').innerHTML = Lines.totalsHtml(c);
          else root.querySelector('#lines').innerHTML = Lines.html(c);
          Lines.refresh(root, c); setDisabled();
        };
        Lines.bind(ed, c, changed, rerender);
        Lines.refresh(root, c);
        const renderActions = () => {
          const a = root.querySelector('#co-actions');
          a.innerHTML = saved ? `<a class="btn" href="#/doc/co/${e(c.id)}">${UI.icon('print')} Preview PDF</a><button class="btn primary" id="co-done">${UI.icon('check')} Done</button>` : '<span class="muted small">Draft not saved yet</span>';
          const d = a.querySelector('#co-done');
          if (d) d.onclick = async () => {
            pending = false; await save();
            const errs = [];
            if (!c.projectId) errs.push('Select a project.');
            if (!String(c.title).trim()) errs.push('Enter a title.');
            if (errs.length) return UI.alert('Almost there', '<ul>' + errs.map((x) => `<li>${e(x)}</li>`).join('') + '</ul>');
            SP.App.go('#/cos/' + c.id);
          };
        };
        renderActions();
        const ul = root.querySelector('#co-unlock');
        if (ul) ul.onclick = async () => {
          if (!(await UI.confirm('Edit a sent proposal?', 'This change order has already been sent to the customer. If you change prices, the PDF will no longer match what the customer received. Consider using <b>Revision Requested</b> status instead.', 'Edit anyway', true))) return;
          locked = false; ed.classList.remove('locked'); setDisabled(); ul.closest('.notice').remove();
        };
        setDisabled();
      },
    };
  }

  /* ---------- detail / workflow ---------- */
  const FLOW = ['Draft', 'Submitted', 'Approved', 'Invoiced', 'Paid'];
  function stepper(c) {
    const idx = { Draft: 0, Submitted: 1, 'Under Review': 1, 'Revision Requested': 1, Approved: 2, 'Work in Progress': 2, Completed: 2, Invoiced: 3, Paid: 4 }[c.status];
    if (idx == null) return `<div class="stepper ended">${UI.pill(c.status)}<span class="muted small">${c.status === 'Rejected' ? 'This change order was rejected.' : 'This change order was cancelled.'}</span></div>`;
    return `<ol class="stepper">${FLOW.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"><span>${i < idx ? UI.icon('check') : i + 1}</span>${i === idx && c.status !== s ? e(c.status) : e(s)}</li>`).join('')}</ol>`;
  }

  V.coView = (id) => {
    const c = Store.get('cos', id);
    if (!c) throw new Error('Change order not found.');
    const f = Store.coFin(c), p = Store.project(c.projectId), cu = Store.customerOfProject(c.projectId);
    const r = C.compute(c);
    const tks = (c.ticketIds || []).map((x) => Store.get('tickets', x)).filter(Boolean);
    const next = { Draft: 'Submitted', Submitted: 'Approved', 'Under Review': 'Approved', 'Revision Requested': 'Submitted', Approved: 'Invoiced', 'Work in Progress': 'Invoiced', Completed: 'Invoiced' }[c.status];
    const html = `
    <div class="page-h"><div><a class="crumb" href="#/cos">${UI.icon('back')} Change Orders</a>
      <h1>${e(c.number)} ${UI.pill(c.status)} ${f.approvedFamily ? UI.pill(f.paymentStatus) : ''} ${UI.sampleTag(c)}</h1>
      <p class="muted">${e(c.title || 'Untitled')} · ${p ? `<a href="#/projects/${e(p.id)}">${e(p.name)}</a>` : 'No project'}${cu ? ' · ' + e(cu.name) : ''}</p></div>
      <div class="page-actions">
        <a class="btn" href="#/doc/co/${e(c.id)}">${UI.icon('print')} Proposal PDF</a>
        <a class="btn" href="#/cos/${e(c.id)}/edit">${UI.icon('edit')} Edit proposal</a>
        ${c.invoice && f.outstandingC > 0 ? `<button class="btn" id="co-pay">${UI.icon('dollar')} Record payment</button>` : ''}
        <button class="btn primary" id="co-status">${UI.icon('flag')} ${next ? 'Update status' : 'Change status'}</button>
        <div class="menu"><button class="btn icon-only" id="co-more" aria-label="More">${UI.icon('more')}</button><div class="menu-pop" hidden>
          <button data-act="dup">${UI.icon('copy')} Duplicate</button><button data-act="del" class="danger">${UI.icon('trash')} Delete</button></div></div>
      </div></div>
    ${stepper(c)}
    <section class="kpis five">
      <div class="kpi"><span class="kpi-l">Proposed amount</span><span class="kpi-v">${m(f.proposedC)}</span></div>
      <div class="kpi good"><span class="kpi-l">Approved amount</span><span class="kpi-v">${f.approvedFamily ? m(f.approvedC) : '—'}</span>${f.approvedFamily && f.approvedC !== f.proposedC ? `<span class="kpi-s">${f.approvedC < f.proposedC ? 'Reduced' : 'Increased'} by ${m(Math.abs(f.proposedC - f.approvedC))}</span>` : ''}</div>
      <div class="kpi"><span class="kpi-l">Invoiced</span><span class="kpi-v">${f.invoicedC ? m(f.invoicedC) : '—'}</span>${f.unbilledC ? `<span class="kpi-s">${m(f.unbilledC)} approved but not billed</span>` : ''}</div>
      <div class="kpi good"><span class="kpi-l">Amount received</span><span class="kpi-v">${m(f.receivedC)}</span></div>
      <div class="kpi ${f.outstandingC ? 'bad' : ''}"><span class="kpi-l">Outstanding balance</span><span class="kpi-v">${m(f.outstandingC)}</span></div>
    </section>
    <section class="grid-2">
      <div class="card"><div class="card-h"><h2>Workflow details</h2></div>
        <dl class="dl">
          <dt>Change order date</dt><dd>${U.date(c.date)}</dd>
          <dt>Submitted</dt><dd>${c.submission ? U.date(c.submission.date) + (c.submission.to ? ' to ' + e(c.submission.to) : '') : '—'}</dd>
          <dt>Approval</dt><dd>${c.approval ? `${U.date(c.approval.date)} by <b>${e(c.approval.by)}</b> · ${m(c.approval.amountC)}${c.approval.ref ? '<br><span class="muted small">Customer ref: ' + e(c.approval.ref) + '</span>' : ''}` : '<span class="muted">Not approved. Approval is only recorded when you enter it.</span>'}</dd>
          ${c.rejection ? `<dt>Rejection</dt><dd>${U.date(c.rejection.date)} – ${e(c.rejection.reason)}</dd>` : ''}
          <dt>Invoice</dt><dd>${c.invoice ? `<b>${e(c.invoice.number)}</b> · ${U.date(c.invoice.date)} · ${m(c.invoice.amountC)}${c.invoice.dueDate ? '<br><span class="muted small">Due ' + U.date(c.invoice.dueDate) + '</span>' : ''}` : '—'}</dd>
          <dt>Schedule impact</dt><dd>${U.num(c.scheduleDays) ? U.fmtNum(c.scheduleDays) + ' working day(s)' : 'None'}${c.scheduleNote ? '<br><span class="muted small">' + e(c.scheduleNote) + '</span>' : ''}</dd>
          <dt>Reason</dt><dd>${e(c.reason || '—')}${c.reasonDetail ? '<br><span class="muted small">' + e(c.reasonDetail) + '</span>' : ''}</dd>
          <dt>T&amp;M tickets</dt><dd>${tks.length ? tks.map((t) => `<a href="#/tickets/${e(t.id)}">${e(t.number)}</a>`).join(', ') : '—'}</dd>
        </dl></div>
      <div class="card"><div class="card-h"><h2>Payments</h2>${c.invoice && f.outstandingC > 0 ? '<button class="btn sm" id="co-pay2">' + UI.icon('plus') + ' Record payment</button>' : ''}</div>
        ${(c.payments || []).length ? `<div class="table-wrap"><table class="tbl compact"><thead><tr><th>Date</th><th>Method / ref</th><th class="r">Amount</th><th></th></tr></thead><tbody>
        ${c.payments.map((x) => `<tr><td>${U.date(x.date)}</td><td>${e(x.method)}${x.ref ? ' · ' + e(x.ref) : ''}</td><td class="r">${m(x.amountC)}</td><td class="r"><button class="icon-btn" data-delpay="${e(x.id)}" aria-label="Remove payment">${UI.icon('trash')}</button></td></tr>`).join('')}
        </tbody><tfoot><tr><td colspan="2">Received</td><td class="r">${m(f.receivedC)}</td><td></td></tr><tr><td colspan="2">Outstanding balance</td><td class="r"><b>${m(f.outstandingC)}</b></td><td></td></tr></tfoot></table></div>`
        : `<p class="muted">${c.invoice ? 'No payments recorded yet.' : 'Payments can be recorded after the change order is approved and invoiced.'}</p>`}</div>
    </section>
    <section class="grid-2-1">
      <div class="card"><div class="card-h"><h2>Cost breakdown</h2></div><div class="doc-inline">${SP.Docs.lineTables(c, r)}</div></div>
      <div class="card"><div class="card-h"><h2>Totals</h2></div><div class="doc-inline">${SP.Docs.totalsBox(r, 'Proposed total')}</div></div>
    </section>
    <div class="card"><div class="card-h"><h2>Status history</h2></div>
      <ol class="timeline">${(c.history || []).slice().reverse().map((h) => `<li><span class="tl-dot"></span><div>${UI.pill(h.status)} <b>${U.date(h.date)}</b>${h.from && h.from !== h.status ? ` <span class="muted small">from ${e(h.from)}</span>` : ''}${h.note ? `<p>${e(h.note)}</p>` : ''}<small class="muted">Recorded ${e(U.dateTime(h.at))}</small></div></li>`).join('')}</ol></div>`;
    return {
      title: c.number, html,
      mount(root) {
        root.querySelector('#co-status').onclick = () => statusModal(c, next);
        ['#co-pay', '#co-pay2'].forEach((s) => { const b = root.querySelector(s); if (b) b.onclick = () => paymentModal(c); });
        root.querySelectorAll('[data-delpay]').forEach((b) => (b.onclick = async () => {
          if (!(await UI.confirm('Remove payment?', 'Remove this payment record?', 'Remove', true))) return;
          await Store.removePayment(c, b.dataset.delpay); UI.toast('Payment removed'); SP.App.route();
        }));
        const more = root.querySelector('#co-more'), pop = root.querySelector('.menu-pop');
        more.onclick = (ev) => { ev.stopPropagation(); pop.hidden = !pop.hidden; document.addEventListener('click', () => { pop.hidden = true; }, { once: true }); };
        pop.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
          if (b.dataset.act === 'dup') {
            const n = Store.newCO(c.projectId);
            const copy = Object.assign(U.clone(c), { id: n.id, number: n.number, date: U.today(), status: 'Draft', history: n.history, submission: null, approval: null, rejection: null, invoice: null, payments: [], ticketIds: [], sample: false, created: '', updated: '' });
            await Store.save('cos', copy); await Store.consumeNumber('co', copy.number);
            await Store.log(`Change order ${copy.number} created (copy of ${c.number})`, '#/cos/' + copy.id);
            UI.toast(`Copied to ${copy.number}`); SP.App.go('#/cos/' + copy.id + '/edit');
          }
          if (b.dataset.act === 'del') {
            if (!(await UI.confirm('Delete change order?', `Delete <b>${e(c.number)}</b> including its approval, invoice and payment records? Linked T&amp;M tickets go back to pending. This cannot be undone.${c.status !== 'Draft' ? '<br><br>Tip: use the <b>Cancelled</b> status to keep a record instead.' : ''}`, 'Delete', true))) return;
            await Store.deleteCO(c.id); UI.toast('Change order deleted'); SP.App.go('#/cos');
          }
        }));
      },
    };
  };

  function statusModal(c, suggested) {
    const f = Store.coFin(c);
    const opts = Store.CO_STATUSES.filter((s) => s !== c.status);
    const fieldsFor = (s) => {
      const d = UI.field('Date', 'date', U.today(), { type: 'date', required: true });
      const note = UI.field('Note (optional)', 'note', '', { type: 'textarea', rows: 2, cls: 'span2' });
      switch (s) {
        case 'Submitted': return d + UI.field('Submitted to', 'to', (Store.customerOfProject(c.projectId) || {}).contact || '', {}) + note;
        case 'Approved': return `<div class="notice span2">${UI.icon('info')}<span>Enter the approval exactly as received from the customer. SITEPILOT never marks a change order approved on its own.</span></div>`
          + UI.field('Approval date', 'date', U.today(), { type: 'date', required: true }) + UI.field('Approved by (name)', 'by', '', { required: true, placeholder: 'Name, title, company' })
          + UI.field('Approved amount', 'amount', '', { type: 'number', prefix: U.currencySymbol(), required: true, min: 0, hint: `Proposed amount was ${m(f.proposedC)}. <button type="button" class="linkbtn" data-fill="${U.fromCents(f.proposedC)}">Use proposed amount</button>` })
          + UI.field('Customer CO / PO reference', 'ref', '', {}) + note;
        case 'Rejected': return d + UI.field('Rejection reason', 'reason', '', { type: 'textarea', rows: 3, required: true, cls: 'span2' });
        case 'Invoiced': return UI.field('Invoice number', 'invoiceNo', '', { required: true }) + UI.field('Invoice date', 'date', U.today(), { type: 'date', required: true })
          + UI.field('Invoice amount', 'amount', c.approval ? U.fromCents(Math.max(0, c.approval.amountC - (c.invoice ? 0 : 0))) : '', { type: 'number', prefix: U.currencySymbol(), required: true, min: 0, hint: c.approval ? 'Approved amount: ' + m(c.approval.amountC) : '' })
          + UI.field('Due date', 'dueDate', U.addDays(U.today(), 30), { type: 'date' }) + note;
        case 'Paid': return `<p class="span2">${f.outstandingC ? `<b>${m(f.outstandingC)}</b> is still outstanding. Record the payment first using <b>Record payment</b>, or tick the box below to close it anyway (e.g. written off).` : 'All invoiced amounts have been received.'}</p>` + d + (f.outstandingC ? UI.field('Mark as paid even though a balance remains', 'force', false, { type: 'checkbox', cls: 'span2' }) : '') + note;
        default: return d + note;
      }
    };
    return UI.modal({
      title: `Update status – ${c.number}`, wide: true,
      body: `<div class="form-grid">${UI.field('New status', 'status', suggested || opts[0], { type: 'select', options: opts, cls: 'span2' })}</div><div class="form-grid" id="st-fields"></div>`,
      actions: [{ label: 'Cancel', value: null }, {
        label: 'Save status', kind: 'primary', handler: async (ctx) => {
          const d = UI.formData(ctx.el);
          await Store.setStatus(c, d.status, d);
          UI.toast(`${c.number} is now ${d.status}`);
          SP.App.route();
          return true;
        },
      }],
      onMount(ctx) {
        const sel = ctx.el.querySelector('[name=status]');
        const draw = () => {
          ctx.el.querySelector('#st-fields').innerHTML = fieldsFor(sel.value); ctx.error('');
          const fill = ctx.el.querySelector('[data-fill]');
          if (fill) fill.onclick = () => { ctx.el.querySelector('[name=amount]').value = fill.dataset.fill; };
        };
        sel.onchange = draw; draw();
      },
    });
  }

  function paymentModal(c) {
    const f = Store.coFin(c);
    return UI.modal({
      title: `Record payment – ${c.number}`,
      body: `<p class="muted">Invoice ${e(c.invoice.number)} · ${m(c.invoice.amountC)} · outstanding <b>${m(f.outstandingC)}</b></p>
        <div class="form-grid">${UI.field('Payment date', 'date', U.today(), { type: 'date', required: true })}
        ${UI.field('Amount received', 'amount', '', { type: 'number', prefix: U.currencySymbol(), required: true, min: 0, hint: `<button type="button" class="linkbtn" data-fill="${U.fromCents(f.outstandingC)}">Full balance (${m(f.outstandingC)})</button>` })}
        ${UI.field('Method', 'method', 'Check', { type: 'select', options: ['Check', 'ACH', 'Wire', 'Credit card', 'Cash', 'Retainage release', 'Other'] })}
        ${UI.field('Reference', 'ref', '', { placeholder: 'Check no., transaction ID' })}</div>`,
      actions: [{ label: 'Cancel', value: null }, {
        label: 'Record payment', kind: 'primary', handler: async (ctx) => {
          const d = UI.formData(ctx.el);
          await Store.addPayment(c, d);
          const nf = Store.coFin(c);
          UI.toast(`Payment recorded. Outstanding: ${m(nf.outstandingC)}`);
          if (nf.outstandingC === 0 && c.status !== 'Paid') {
            setTimeout(async () => {
              if (await UI.confirm('Fully paid', `${e(c.number)} is now fully paid. Change status to <b>Paid</b>?`, 'Mark as Paid')) { await Store.setStatus(c, 'Paid', { date: d.date, note: 'Paid in full' }); SP.App.route(); }
            }, 50);
          }
          SP.App.route();
          return true;
        },
      }],
      onMount(ctx) { const b = ctx.el.querySelector('[data-fill]'); b.onclick = () => { ctx.el.querySelector('[name=amount]').value = b.dataset.fill; }; },
    });
  }
})(window.SP);
