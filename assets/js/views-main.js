/* SITEPILOT ChangeOrder - dashboard, global search, document (PDF) view */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, e = U.esc, m = U.money;
  const V = (SP.V = SP.V || {});

  /* ---------- metrics shared by dashboard & reports ---------- */
  SP.metrics = (cos, tickets) => {
    const live = cos.filter((c) => c.status !== 'Cancelled');
    const k = { count: live.length, submittedC: 0, approvedC: 0, pendingC: 0, rejectedC: 0, unbilledC: 0, invoicedC: 0, receivedC: 0, outstandingC: 0, approvedN: 0, rejectedN: 0, pendingN: 0, draftN: 0 };
    for (const c of cos) {
      const f = Store.coFin(c);
      if (f.submitted) k.submittedC += f.proposedC;
      if (f.approvedFamily) { k.approvedC += f.approvedC; k.approvedN++; }
      if (f.pending) { k.pendingC += f.proposedC; k.pendingN++; }
      if (f.rejected) { k.rejectedC += f.proposedC; k.rejectedN++; }
      if (c.status === 'Draft') k.draftN++;
      k.unbilledC += f.unbilledC; k.invoicedC += f.invoicedC; k.receivedC += f.receivedC; k.outstandingC += f.outstandingC;
    }
    k.pendingTickets = tickets.filter((t) => t.status === 'Draft' || t.status === 'Submitted').length;
    k.pendingTicketsC = tickets.filter((t) => t.status === 'Draft' || t.status === 'Submitted').reduce((s, t) => s + Store.ticketTotal(t), 0);
    const decided = k.approvedN + k.rejectedN;
    k.approvalRate = decided ? (k.approvedN / decided) * 100 : NaN;
    return k;
  };

  const kpi = (label, value, sub, tone, href) => `<a class="kpi ${tone || ''}" ${href ? `href="${href}"` : ''}><span class="kpi-l">${e(label)}</span><span class="kpi-v">${value}</span>${sub ? `<span class="kpi-s">${sub}</span>` : ''}</a>`;

  V.dashboard = () => {
    const pf = sessionStorage.getItem('sp-dash-project') || '';
    const cos = S.cos.filter((c) => !pf || c.projectId === pf);
    const tickets = S.tickets.filter((t) => !pf || t.projectId === pf);
    const k = SP.metrics(cos, tickets);

    // monthly: last 12 months, submitted value by submission month, approved value by approval month
    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) months.push(U.iso(new Date(now.getFullYear(), now.getMonth() - i, 1)).slice(0, 7));
    const monthly = months.map((mk) => {
      let sub = 0, app = 0;
      for (const c of cos) {
        const f = Store.coFin(c);
        if (c.submission && U.monthKey(c.submission.date) === mk && f.submitted) sub += f.proposedC;
        if (c.approval && U.monthKey(c.approval.date) === mk && f.approvedFamily) app += f.approvedC;
      }
      return { label: U.monthLabel(mk, true), values: [sub, app] };
    });
    const firstActive = monthly.findIndex((x) => x.values[0] || x.values[1]);
    const monthlyShown = monthly.slice(Math.max(0, Math.min(firstActive < 0 ? 6 : firstActive, 6)));

    const projRows = S.projects.filter((p) => !pf || p.id === pf).map((p) => {
      const pc = S.cos.filter((c) => c.projectId === p.id);
      const kk = SP.metrics(pc, []);
      return { label: p.name, value: kk.approvedC, sub: `${pc.length} CO${pc.length === 1 ? '' : 's'} · pending ${m(kk.pendingC)} · original contract ${m(p.contractC || 0)}` };
    }).sort((a, b) => b.value - a.value);

    const custRows = S.customers.map((c) => {
      const pids = new Set(S.projects.filter((p) => p.customerId === c.id).map((p) => p.id));
      const list = cos.filter((x) => pids.has(x.projectId));
      return { c, list, k: SP.metrics(list, []) };
    }).filter((r) => r.list.length).sort((a, b) => b.k.submittedC - a.k.submittedC);

    const outstanding = cos.map((c) => ({ c, f: Store.coFin(c) })).filter((x) => x.f.outstandingC > 0).sort((a, b) => (a.c.invoice.date < b.c.invoice.date ? -1 : 1));
    const statusCounts = Store.CO_STATUSES.map((s) => [s, cos.filter((c) => c.status === s).length]).filter((x) => x[1]);

    const html = `
    <div class="page-h"><div><h1>Dashboard</h1><p class="muted">Live totals from your saved T&amp;M tickets and change orders.</p></div>
      <div class="page-actions"><select id="dash-proj" class="sel" aria-label="Filter by project"><option value="">All projects</option>${S.projects.map((p) => `<option value="${e(p.id)}" ${p.id === pf ? 'selected' : ''}>${e(p.name)}</option>`).join('')}</select></div></div>
    ${!S.cos.length && !S.tickets.length ? `<div class="card getting-started"><h2>Get started in 4 steps</h2><ol class="steps">
      <li class="${S.settings.company.name ? 'done' : ''}"><a href="#/settings">Add your company details, logo and labor rates</a></li>
      <li class="${S.customers.length ? 'done' : ''}"><a href="#/customers">Add a customer (general contractor or owner)</a></li>
      <li class="${S.projects.length ? 'done' : ''}"><a href="#/projects">Create a project</a></li>
      <li><a href="#/tickets/new">Write your first T&amp;M ticket</a></li></ol></div>` : ''}
    <section class="kpis">
      ${kpi('Total change orders', String(k.count), `${k.draftN} draft · ${k.pendingN} awaiting approval`, '', '#/cos')}
      ${kpi('Submitted value', m(k.submittedC), 'All COs sent to customers', '', '#/cos')}
      ${kpi('Approved value', m(k.approvedC), `${k.approvedN} approved change orders`, 'good', '#/cos?status=approved')}
      ${kpi('Pending approval', m(k.pendingC), `${k.pendingN} submitted / under review`, 'warn', '#/cos?status=pending')}
      ${kpi('Rejected value', m(k.rejectedC), `${k.rejectedN} rejected`, 'bad', '#/cos?status=Rejected')}
      ${kpi('Approved, not yet billed', m(k.unbilledC), 'Invoice these to get paid', 'warn', '#/cos?pay=Unbilled')}
      ${kpi('Total invoiced', m(k.invoicedC), '', '', '#/reports/outstanding')}
      ${kpi('Amount received', m(k.receivedC), '', 'good', '#/reports/outstanding')}
      ${kpi('Outstanding receivables', m(k.outstandingC), `${outstanding.length} open invoice${outstanding.length === 1 ? '' : 's'}`, k.outstandingC ? 'bad' : '', '#/reports/outstanding')}
      ${kpi('Pending T&M tickets', String(k.pendingTickets), `${m(k.pendingTicketsC)} not yet on a change order`, k.pendingTickets ? 'warn' : '', '#/tickets?status=pending')}
    </section>
    <section class="grid-2-1">
      <div class="card"><div class="card-h"><h2>Monthly change orders</h2><span class="muted small">Submitted vs approved, by month</span></div>
        ${UI.barChart(monthlyShown, { series: [{ name: 'Submitted', color: '#93B4F5' }, { name: 'Approved', color: '#1F5BD8' }], label: 'Monthly change order values' })}</div>
      <div class="card center-card"><div class="card-h"><h2>Approval rate</h2></div>
        ${UI.donut(k.approvalRate, 'approved')}
        <p class="muted small">${k.approvedN} approved · ${k.rejectedN} rejected${k.pendingN ? ' · ' + k.pendingN + ' still pending' : ''}</p>
        <div class="status-mini">${statusCounts.map(([s, n]) => `<a href="#/cos?status=${encodeURIComponent(s)}">${UI.pill(s)}<b>${n}</b></a>`).join('') || '<span class="muted small">No change orders yet</span>'}</div>
      </div>
    </section>
    <section class="grid-2">
      <div class="card"><div class="card-h"><h2>Approved change order revenue by project</h2><a class="small" href="#/reports/projects">Full report</a></div>
        ${projRows.length ? UI.hbars(projRows) : '<p class="muted">No projects yet.</p>'}</div>
      <div class="card"><div class="card-h"><h2>Customers</h2><a class="small" href="#/reports/customers">Full report</a></div>
        ${custRows.length ? `<div class="table-wrap"><table class="tbl compact"><thead><tr><th>Customer</th><th class="r">COs</th><th class="r">Submitted</th><th class="r">Approved</th><th class="r">Outstanding</th></tr></thead><tbody>
        ${custRows.map((r) => `<tr><td><a href="#/customers/${e(r.c.id)}">${e(r.c.name)}</a></td><td class="r">${r.list.length}</td><td class="r">${m(r.k.submittedC)}</td><td class="r">${m(r.k.approvedC)}</td><td class="r">${m(r.k.outstandingC)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No change orders yet.</p>'}</div>
    </section>
    <section class="grid-2">
      <div class="card"><div class="card-h"><h2>Outstanding payments</h2><a class="small" href="#/reports/outstanding">Aging report</a></div>
        ${outstanding.length ? `<div class="table-wrap"><table class="tbl compact"><thead><tr><th>Change order</th><th>Invoice</th><th class="r">Days</th><th class="r">Balance</th></tr></thead><tbody>
        ${outstanding.map(({ c, f }) => `<tr><td><a href="#/cos/${e(c.id)}">${e(c.number)}</a> <span class="muted small">${e(Store.customerOfProject(c.projectId) ? Store.customerOfProject(c.projectId).name : '')}</span></td><td>${e(c.invoice.number)}<br><span class="muted small">${U.date(c.invoice.date)}</span></td><td class="r">${Math.max(0, U.daysBetween(c.invoice.date, U.today()))}</td><td class="r"><b>${m(f.outstandingC)}</b></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Nothing outstanding. Nice work.</p>'}</div>
      <div class="card"><div class="card-h"><h2>Recent activity</h2></div>
        <ul class="activity">${S.activity.slice(0, 9).map((a) => `<li><span class="act-dot"></span><div>${a.ref ? `<a href="${e(a.ref)}">${e(a.text)}</a>` : e(a.text)}<small>${e(U.dateTime(a.at))}</small></div></li>`).join('') || '<li class="muted">No activity yet.</li>'}</ul></div>
    </section>`;
    return {
      html, title: 'Dashboard',
      mount(root) {
        root.querySelector('#dash-proj').onchange = (ev) => { sessionStorage.setItem('sp-dash-project', ev.target.value); SP.App.route(); };
      },
    };
  };

  /* ---------- global search ---------- */
  V.search = (q) => {
    const s = q.trim().toLowerCase();
    const hit = (...vals) => vals.some((v) => String(v || '').toLowerCase().includes(s));
    const res = s ? {
      tickets: S.tickets.filter((t) => hit(t.number, t.description, t.location, Store.projectLabel(t.projectId), (Store.customerOfProject(t.projectId) || {}).name, t.requestedBy)),
      cos: S.cos.filter((c) => hit(c.number, c.title, c.description, Store.projectLabel(c.projectId), (Store.customerOfProject(c.projectId) || {}).name, c.invoice && c.invoice.number, c.approval && c.approval.ref)),
      projects: S.projects.filter((p) => hit(p.name, p.number, p.contractNo, p.address, p.pm)),
      customers: S.customers.filter((c) => hit(c.name, c.contact, c.email, c.phone, c.ref)),
    } : { tickets: [], cos: [], projects: [], customers: [] };
    const total = res.tickets.length + res.cos.length + res.projects.length + res.customers.length;
    const sec = (title, items, row) => (items.length ? `<div class="card"><div class="card-h"><h2>${title} <span class="count">${items.length}</span></h2></div><ul class="results">${items.map(row).join('')}</ul></div>` : '');
    return {
      title: 'Search',
      html: `<div class="page-h"><div><h1>Search results</h1><p class="muted">${s ? `${total} result${total === 1 ? '' : 's'} for “${e(q)}”` : 'Type in the search box above.'}</p></div></div>
      ${sec('Change orders', res.cos, (c) => `<li><a href="#/cos/${e(c.id)}"><b>${e(c.number)}</b> ${e(c.title)}</a> ${UI.pill(c.status)} <span class="muted small">${e(Store.projectLabel(c.projectId))} · ${m(Store.coFin(c).proposedC)}</span></li>`)}
      ${sec('T&amp;M tickets', res.tickets, (t) => `<li><a href="#/tickets/${e(t.id)}"><b>${e(t.number)}</b> ${e((t.description || '').slice(0, 90))}</a> ${UI.pill(t.status)} <span class="muted small">${U.date(t.date)} · ${e(Store.projectLabel(t.projectId))}</span></li>`)}
      ${sec('Projects', res.projects, (p) => `<li><a href="#/projects/${e(p.id)}"><b>${e(p.number)}</b> ${e(p.name)}</a></li>`)}
      ${sec('Customers', res.customers, (c) => `<li><a href="#/customers/${e(c.id)}"><b>${e(c.name)}</b></a> <span class="muted small">${e(c.contact)}</span></li>`)}
      ${s && !total ? UI.empty('search', 'No matches', 'Try a ticket number, change order number, project or customer name.') : ''}`,
      mount() { const i = document.getElementById('gsearch-q'); if (i) i.value = q; },
    };
  };

  /* ---------- printable document view ---------- */
  V.doc = async (kind, id) => {
    let body = '', title = '', back = '#/dashboard', fname = '';
    if (kind === 'ticket') {
      const t = Store.get('tickets', id);
      if (!t) throw new Error('T&M ticket not found.');
      body = SP.Docs.ticket(t, await Store.filesFor(t.id));
      title = `${t.number} T&M Ticket`; back = '#/tickets/' + t.id;
      fname = `${t.number} T&M Ticket - ${(Store.project(t.projectId) || {}).name || ''}`;
    } else if (kind === 'co') {
      const c = Store.get('cos', id);
      if (!c) throw new Error('Change order not found.');
      body = SP.Docs.co(c);
      title = `${c.number} Change Order Proposal`; back = '#/cos/' + c.id;
      fname = `${c.number} Change Order Proposal - ${(Store.project(c.projectId) || {}).name || ''}`;
    } else if (kind === 'blank-ticket') { body = SP.Docs.blankTicket(); title = 'Blank T&M Ticket (field form)'; back = '#/tickets'; fname = 'Blank T&M Ticket'; }
    else if (kind === 'blank-co') { body = SP.Docs.blankCO(); title = 'Blank Change Order Form'; back = '#/cos'; fname = 'Blank Change Order Form'; }
    else throw new Error('Unknown document');
    return {
      title: fname,
      html: `<div class="doc-toolbar no-print"><a class="btn" href="${back}">${UI.icon('back')} Back</a><div class="grow"><b>${e(title)}</b><span class="muted small">To save a PDF: click <b>Print / Save as PDF</b> and choose <b>Save as PDF</b> as the printer.</span></div><button class="btn primary" id="doc-print">${UI.icon('print')} Print / Save as PDF</button></div>
        <div class="doc-stage print-area">${body}</div>`,
      mount(root) {
        root.querySelector('#doc-print').onclick = () => window.print();
        document.title = fname.replace(/[\\/:*?"<>|]+/g, '-');
      },
    };
  };
})(window.SP);
