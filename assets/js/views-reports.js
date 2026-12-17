/* SITEPILOT ChangeOrder - reports and exports (CSV / Excel / print-to-PDF) */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, C = SP.Calc, e = U.esc, m = U.money;
  const V = (SP.V = SP.V || {});

  const col = (h, t, o) => Object.assign({ h, t: t || 'text' }, o || {});
  const inRange = (d, f) => (!f.from || (d && d >= f.from)) && (!f.to || (d && d <= f.to));
  const projOK = (pid, f) => (!f.project || pid === f.project) && (!f.customer || (Store.customerOfProject(pid) || {}).id === f.customer);
  const pName = (pid) => (Store.project(pid) || {}).name || '';
  const pNo = (pid) => (Store.project(pid) || {}).number || '';
  const cName = (pid) => (Store.customerOfProject(pid) || {}).name || '';

  function ticketLines(f, kind) {
    const rows = [];
    for (const t of S.tickets.filter((t) => t.status !== 'Void' && projOK(t.projectId, f) && inRange(t.date, f)).sort((a, b) => (a.date < b.date ? -1 : 1))) {
      const r = C.compute(t);
      (t[kind] || []).forEach((x, i) => rows.push({ t, x, r: r[kind][i], cfg: r.cfg }));
    }
    return rows;
  }

  const REPORTS = {
    register: {
      title: 'Change order register', desc: 'Every change order with approval, invoice and payment details.', dateField: 'Change order date',
      build(f) {
        const list = S.cos.filter((c) => projOK(c.projectId, f) && inRange(c.date, f)).sort((a, b) => (a.number < b.number ? -1 : 1));
        return {
          columns: [col('CO number'), col('Date', 'date'), col('Project no.'), col('Project'), col('Customer'), col('Title'), col('Reason'), col('Status'), col('Submitted', 'date'), col('Proposed', 'money', { sum: 1 }), col('Approval date', 'date'), col('Approved by'), col('Approved amount', 'money', { sum: 1 }), col('Customer ref.'), col('Invoice no.'), col('Invoice date', 'date'), col('Invoiced', 'money', { sum: 1 }), col('Received', 'money', { sum: 1 }), col('Outstanding', 'money', { sum: 1 }), col('Payment status'), col('Schedule days', 'number'), col('Rejection reason'), col('Sample data')],
          rows: list.map((c) => {
            const x = Store.coFin(c);
            return [c.number, c.date, pNo(c.projectId), pName(c.projectId), cName(c.projectId), c.title, c.reason, c.status, c.submission ? c.submission.date : '', x.proposedC, c.approval ? c.approval.date : '', c.approval ? c.approval.by : '', x.approvedFamily ? x.approvedC : '', c.approval ? c.approval.ref : '', c.invoice ? c.invoice.number : '', c.invoice ? c.invoice.date : '', x.invoicedC || '', x.receivedC || '', x.outstandingC || '', x.paymentStatus, U.num(c.scheduleDays), c.rejection ? c.rejection.reason : '', c.sample ? 'Yes' : ''];
          }),
        };
      },
    },
    projects: {
      title: 'Project change order report', desc: 'Original vs revised contract value and change order status per project.', noDate: true,
      build(f) {
        const list = S.projects.filter((p) => (!f.project || p.id === f.project) && (!f.customer || p.customerId === f.customer));
        return {
          columns: [col('Project no.'), col('Project'), col('Customer'), col('Status'), col('Original contract', 'money', { sum: 1 }), col('COs', 'int', { sum: 1 }), col('Submitted', 'money', { sum: 1 }), col('Pending approval', 'money', { sum: 1 }), col('Approved', 'money', { sum: 1 }), col('Rejected', 'money', { sum: 1 }), col('Revised contract', 'money', { sum: 1 }), col('CO growth %', 'pct'), col('Invoiced', 'money', { sum: 1 }), col('Received', 'money', { sum: 1 }), col('Outstanding', 'money', { sum: 1 }), col('Pending tickets', 'int', { sum: 1 })],
          rows: list.map((p) => {
            const cos = S.cos.filter((c) => c.projectId === p.id);
            const k = SP.metrics(cos, S.tickets.filter((t) => t.projectId === p.id));
            return [p.number, p.name, (Store.customer(p.customerId) || {}).name || '', p.status, p.contractC || 0, cos.filter((c) => c.status !== 'Cancelled').length, k.submittedC, k.pendingC, k.approvedC, k.rejectedC, (p.contractC || 0) + k.approvedC, p.contractC ? Math.round((k.approvedC / p.contractC) * 10000) / 100 : 0, k.invoicedC, k.receivedC, k.outstandingC, k.pendingTickets];
          }),
        };
      },
    },
    customers: {
      title: 'Customer change order report', desc: 'Submitted, approved and outstanding amounts by customer.', noDate: true,
      build(f) {
        const list = S.customers.filter((c) => !f.customer || c.id === f.customer);
        return {
          columns: [col('Customer'), col('Contact'), col('Projects', 'int', { sum: 1 }), col('COs', 'int', { sum: 1 }), col('Submitted', 'money', { sum: 1 }), col('Pending approval', 'money', { sum: 1 }), col('Approved', 'money', { sum: 1 }), col('Rejected', 'money', { sum: 1 }), col('Approval rate %', 'pct'), col('Invoiced', 'money', { sum: 1 }), col('Received', 'money', { sum: 1 }), col('Outstanding', 'money', { sum: 1 })],
          rows: list.map((c) => {
            const pids = S.projects.filter((p) => p.customerId === c.id && (!f.project || p.id === f.project)).map((p) => p.id);
            const cos = S.cos.filter((x) => pids.includes(x.projectId));
            const k = SP.metrics(cos, []);
            return [c.name, c.contact, pids.length, cos.filter((x) => x.status !== 'Cancelled').length, k.submittedC, k.pendingC, k.approvedC, k.rejectedC, isFinite(k.approvalRate) ? Math.round(k.approvalRate * 10) / 10 : '', k.invoicedC, k.receivedC, k.outstandingC];
          }),
        };
      },
    },
    labour: {
      title: 'Labor cost report', desc: 'Labor hours and billing from T&M tickets, with a summary by classification.', dateField: 'Work date',
      build(f) {
        const lines = ticketLines(f, 'labour');
        const byCls = {};
        for (const { x, r } of lines) {
          const k = x.classification || 'Unclassified';
          const b = (byCls[k] = byCls[k] || { reg: 0, ot: 0, dt: 0, c: 0 });
          b.reg += r.regHours; b.ot += r.otHours; b.dt += r.dtHours; b.c += r.totalC;
        }
        return {
          columns: [col('Work date', 'date'), col('Ticket'), col('Ticket status'), col('Project'), col('Employee / crew'), col('Classification'), col('Workers', 'number'), col('Reg hrs (total)', 'number', { sum: 1 }), col('OT hrs (total)', 'number', { sum: 1 }), col('DT hrs (total)', 'number', { sum: 1 }), col('Rate', 'money'), col('Regular', 'money', { sum: 1 }), col('Overtime', 'money', { sum: 1 }), col('Double time', 'money', { sum: 1 }), col('Total', 'money', { sum: 1 })],
          rows: lines.map(({ t, x, r }) => [t.date, t.number, t.status, pName(t.projectId), x.employee, x.classification, U.num(x.workers), r.regHours, r.otHours, r.dtHours, U.toCents(x.rate), r.regC, r.otC, r.dtC, r.totalC]),
          summary: {
            title: 'Summary by classification',
            columns: [col('Classification'), col('Regular hrs', 'number', { sum: 1 }), col('OT hrs', 'number', { sum: 1 }), col('DT hrs', 'number', { sum: 1 }), col('Total hrs', 'number', { sum: 1 }), col('Billed', 'money', { sum: 1 })],
            rows: Object.entries(byCls).sort((a, b) => b[1].c - a[1].c).map(([k, b]) => [k, b.reg, b.ot, b.dt, b.reg + b.ot + b.dt, b.c]),
          },
        };
      },
    },
    material: {
      title: 'Material cost report', desc: 'Material quantities, cost and markup from T&M tickets.', dateField: 'Work date',
      build(f) {
        const lines = ticketLines(f, 'materials');
        return {
          columns: [col('Work date', 'date'), col('Ticket'), col('Project'), col('Description'), col('Qty', 'number'), col('Unit'), col('Unit price', 'price'), col('Cost', 'money', { sum: 1 }), col('Markup %', 'pct'), col('Markup', 'money', { sum: 1 }), col('Extended', 'money', { sum: 1 })],
          rows: lines.map(({ t, x, r }) => [t.date, t.number, pName(t.projectId), x.desc, U.num(x.qty), x.unit, U.num(x.unitPrice), r.costC, U.num(x.markupPct), r.markupC, r.totalC]),
        };
      },
    },
    equipment: {
      title: 'Equipment cost report', desc: 'Equipment hours and charges from T&M tickets.', dateField: 'Work date',
      build(f) {
        const lines = ticketLines(f, 'equipment');
        return {
          columns: [col('Work date', 'date'), col('Ticket'), col('Project'), col('Equipment'), col('Qty', 'number'), col('Hours', 'number', { sum: 1 }), col('Hourly rate', 'money'), col('Total', 'money', { sum: 1 })],
          rows: lines.map(({ t, x, r }) => [t.date, t.number, pName(t.projectId), x.desc, U.num(x.qty), U.num(x.hours), U.toCents(x.rate), r.totalC]),
        };
      },
    },
    outstanding: {
      title: 'Outstanding payment report', desc: 'Open change order invoices with aging.', dateField: 'Invoice date',
      build(f) {
        const today = U.today();
        const list = S.cos.filter((c) => projOK(c.projectId, f) && c.invoice && inRange(c.invoice.date, f)).map((c) => ({ c, x: Store.coFin(c) })).filter(({ x }) => x.outstandingC > 0).sort((a, b) => (a.c.invoice.date < b.c.invoice.date ? -1 : 1));
        const bucket = (c) => {
          const due = c.invoice.dueDate || c.invoice.date;
          const late = U.daysBetween(due, today);
          return late <= 0 ? 'Current' : late <= 30 ? '1–30 days past due' : late <= 60 ? '31–60 days past due' : late <= 90 ? '61–90 days past due' : 'Over 90 days past due';
        };
        return {
          columns: [col('CO number'), col('Project'), col('Customer'), col('Invoice no.'), col('Invoice date', 'date'), col('Due date', 'date'), col('Days since invoice', 'int'), col('Aging'), col('Invoiced', 'money', { sum: 1 }), col('Received', 'money', { sum: 1 }), col('Balance', 'money', { sum: 1 })],
          rows: list.map(({ c, x }) => [c.number, pName(c.projectId), cName(c.projectId), c.invoice.number, c.invoice.date, c.invoice.dueDate, Math.max(0, U.daysBetween(c.invoice.date, today)), bucket(c), x.invoicedC, x.receivedC, x.outstandingC]),
        };
      },
    },
    monthly: {
      title: 'Monthly financial summary', desc: 'T&M tickets, proposals, approvals, invoices and cash received per month.', dateField: 'Month',
      build(f) {
        const months = {};
        const add = (d, k, v) => { if (!d || !inRange(d, f)) return; const mk = U.monthKey(d); const o = (months[mk] = months[mk] || { tn: 0, tv: 0, cn: 0, pv: 0, sv: 0, av: 0, iv: 0, rv: 0 }); o[k] += v; };
        for (const t of S.tickets.filter((t) => t.status !== 'Void' && projOK(t.projectId, f))) { add(t.date, 'tn', 1); add(t.date, 'tv', Store.ticketTotal(t)); }
        for (const c of S.cos.filter((c) => projOK(c.projectId, f) && c.status !== 'Cancelled')) {
          const x = Store.coFin(c);
          add(c.date, 'cn', 1); add(c.date, 'pv', x.proposedC);
          if (c.submission && x.submitted) add(c.submission.date, 'sv', x.proposedC);
          if (c.approval && x.approvedFamily) add(c.approval.date, 'av', x.approvedC);
          if (c.invoice && x.invoicedC) add(c.invoice.date, 'iv', x.invoicedC);
          for (const p of c.payments || []) add(p.date, 'rv', p.amountC);
        }
        return {
          columns: [col('Month'), col('T&M tickets', 'int', { sum: 1 }), col('T&M value', 'money', { sum: 1 }), col('COs created', 'int', { sum: 1 }), col('Proposed value', 'money', { sum: 1 }), col('Submitted', 'money', { sum: 1 }), col('Approved', 'money', { sum: 1 }), col('Invoiced', 'money', { sum: 1 }), col('Received', 'money', { sum: 1 })],
          rows: Object.keys(months).sort().map((k) => { const o = months[k]; return [U.monthLabel(k), o.tn, o.tv, o.cn, o.pv, o.sv, o.av, o.iv, o.rv]; }),
        };
      },
    },
    tickets: {
      title: 'T&M ticket register', desc: 'All T&M tickets with their cost build-up and change order link.', dateField: 'Work date',
      build(f) {
        const list = S.tickets.filter((t) => projOK(t.projectId, f) && inRange(t.date, f)).sort((a, b) => (a.number < b.number ? -1 : 1));
        return ticketRegister(list);
      },
    },
  };
  function ticketRegister(list) {
    return {
      columns: [col('Ticket'), col('Work date', 'date'), col('Project no.'), col('Project'), col('Customer'), col('Location'), col('Description'), col('Reason'), col('Requested by'), col('Status'), col('Change order'), col('Labor hrs', 'number', { sum: 1 }), col('Labor', 'money', { sum: 1 }), col('Material', 'money', { sum: 1 }), col('Equipment', 'money', { sum: 1 }), col('Other', 'money', { sum: 1 }), col('Direct cost', 'money', { sum: 1 }), col('Overhead', 'money', { sum: 1 }), col('Profit', 'money', { sum: 1 }), col('Tax', 'money', { sum: 1 }), col('Total', 'money', { sum: 1 }), col('Customer signed')],
      rows: list.map((t) => {
        const r = C.compute(t).t;
        const co = t.coId ? Store.get('cos', t.coId) : null;
        return [t.number, t.date, pNo(t.projectId), pName(t.projectId), cName(t.projectId), t.location, t.description, t.reason, t.requestedBy, t.status, co ? co.number : '', r.labourHours, r.labourC, r.materialC, r.equipmentC, r.extrasC, r.directC, r.overheadC, r.profitC, r.taxC, r.grandC, t.ack && t.ack.sig ? 'Yes' : 'No'];
      }),
    };
  }

  function totalsRow(cols, rows) {
    if (!rows.length || !cols.some((c) => c.sum)) return null;
    return cols.map((c, i) => (i === 0 ? 'Total' : c.sum ? rows.reduce((s, r) => s + U.num(r[i]), 0) : ''));
  }
  const fmt = (v, t) => {
    if (v === '' || v == null) return '';
    if (t === 'money') return m(v);
    if (t === 'date') return U.date(v);
    if (t === 'number') return U.fmtNum(v);
    if (t === 'int') return U.fmtNum(v, 0);
    if (t === 'pct') return U.fmtNum(v) + '%';
    if (t === 'price') return U.fmtPrice(v);
    return e(v);
  };
  const tableHtml = (cols, rows) => {
    const tot = totalsRow(cols, rows);
    const right = (t) => ['money', 'number', 'int', 'pct', 'price'].includes(t);
    return `<div class="table-wrap"><table class="tbl report"><thead><tr>${cols.map((c) => `<th class="${right(c.t) ? 'r' : ''}">${e(c.h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((v, i) => `<td class="${right(cols[i].t) ? 'r nowrap' : cols[i].t === 'date' ? 'nowrap' : ''}">${fmt(v, cols[i].t)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="muted">No records for these filters.</td></tr>`}</tbody>
      ${tot ? `<tfoot><tr>${tot.map((v, i) => `<td class="${right(cols[i].t) ? 'r nowrap' : ''}">${i === 0 ? 'Total' : fmt(v, cols[i].t)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`;
  };

  const csvVal = (v, t) => (v === '' || v == null ? '' : t === 'money' ? (U.num(v) / 100).toFixed(2) : t === 'date' ? U.date(v) : v);
  function exportReport(key, data, format, f) {
    const R = REPORTS[key] || { title: data.title || 'Export' };
    const base = `SITEPILOT ${R.title} ${U.today()}`;
    if (format === 'csv') {
      const rows = data.rows.map((r) => r.map((v, i) => csvVal(v, data.columns[i].t)));
      const tot = totalsRow(data.columns, data.rows);
      if (tot) rows.push(tot.map((v, i) => csvVal(v, data.columns[i].t)));
      U.download(base + '.csv', U.csv(data.columns.map((c) => c.h), rows), 'text/csv;charset=utf-8');
    } else {
      const sheets = [toSheet(R.title, data, f)];
      if (data.summary) sheets.push(toSheet(data.summary.title, data.summary, f));
      U.download(base + '.xlsx', U.xlsx(sheets));
    }
    UI.toast('Export downloaded');
  }
  function filterText(f) {
    const parts = [];
    if (f.project) parts.push('Project: ' + pName(f.project));
    if (f.customer) parts.push('Customer: ' + ((Store.customer(f.customer) || {}).name || ''));
    if (f.from || f.to) parts.push(`Dates: ${f.from ? U.date(f.from) : 'start'} – ${f.to ? U.date(f.to) : 'today'}`);
    return parts.join(' · ');
  }
  function toSheet(title, data, f) {
    return {
      name: title, title: `${S.settings.company.name || 'SITEPILOT ChangeOrder'} – ${title}`,
      subtitle: `Generated ${U.dateTime(U.nowISO())}${f && filterText(f) ? ' · ' + filterText(f) : ''}`,
      columns: data.columns.map((c) => ({ header: c.h, type: c.t === 'pct' ? 'number' : c.t, width: Math.max(10, Math.min(46, c.h.length + 6, c.t === 'text' ? 30 : 16)) })),
      rows: data.rows, totals: totalsRow(data.columns, data.rows),
    };
  }

  const getFilters = () => { const q = SP.App.query; return { project: q.get('project') || '', customer: q.get('customer') || '', from: q.get('from') || '', to: q.get('to') || '' }; };

  V.reports = () => ({
    title: 'Reports',
    html: `<div class="page-h"><div><h1>Reports &amp; exports</h1><p class="muted">Every report reads your saved records. Export to Excel or CSV, or print to PDF.</p></div>
      <div class="page-actions"><button class="btn primary" id="r-all">${UI.icon('download')} Full Excel workbook (all reports)</button></div></div>
      <div class="report-grid">${Object.entries(REPORTS).map(([k, r]) => `<a class="card report-card" href="#/reports/${k}">${UI.icon('report')}<h3>${e(r.title)}</h3><p class="muted small">${e(r.desc)}</p><span class="small link">Open report ${UI.icon('arrow')}</span></a>`).join('')}
      <a class="card report-card" href="#/cos">${UI.icon('co')}<h3>Change order proposal PDF</h3><p class="muted small">Open any change order and click <b>Proposal PDF</b>.</p></a>
      <a class="card report-card" href="#/tickets">${UI.icon('ticket')}<h3>T&amp;M ticket PDF</h3><p class="muted small">Open any T&amp;M ticket and click <b>PDF</b>. A printable blank field form is also available.</p></a></div>`,
    mount(root) { root.querySelector('#r-all').onclick = () => SP.Reports.workbook(); },
  });

  V.report = (key) => {
    const R = REPORTS[key];
    if (!R) throw new Error('Report not found.');
    const f = getFilters();
    const data = R.build(f);
    const c = S.settings.company;
    return {
      title: R.title,
      html: `<div class="page-h no-print"><div><a class="crumb" href="#/reports">${UI.icon('back')} Reports</a><h1>${e(R.title)}</h1><p class="muted">${e(R.desc)}</p></div>
        <div class="page-actions"><button class="btn" data-x="csv">${UI.icon('download')} CSV</button><button class="btn" data-x="xlsx">${UI.icon('download')} Excel</button><button class="btn primary" id="r-print">${UI.icon('print')} Print / PDF</button></div></div>
      <div class="card no-print"><form class="filters" id="rfilters">
        <select name="project" class="sel"><option value="">All projects</option>${S.projects.map((p) => `<option value="${e(p.id)}" ${p.id === f.project ? 'selected' : ''}>${e(p.name)}</option>`).join('')}</select>
        <select name="customer" class="sel"><option value="">All customers</option>${S.customers.map((x) => `<option value="${e(x.id)}" ${x.id === f.customer ? 'selected' : ''}>${e(x.name)}</option>`).join('')}</select>
        ${R.noDate ? '' : `<label class="mini">${e(R.dateField || 'Date')} from<input type="date" name="from" value="${e(f.from)}"></label><label class="mini">to<input type="date" name="to" value="${e(f.to)}"></label>`}
        <button type="button" class="btn sm ghost" id="rf-clear">Clear</button></form></div>
      <div class="card print-area report-print">
        <div class="report-head"><div>${c.logo ? `<img src="${e(c.logo)}" alt="" class="report-logo">` : ''}<div><b>${e(c.name || 'SITEPILOT ChangeOrder')}</b><h2>${e(R.title)}</h2><span class="muted small">Generated ${e(U.dateTime(U.nowISO()))}${filterText(f) ? ' · ' + e(filterText(f)) : ''}</span></div></div></div>
        ${tableHtml(data.columns, data.rows)}
        ${data.summary ? `<h3 class="sum-h">${e(data.summary.title)}</h3>${tableHtml(data.summary.columns, data.summary.rows)}` : ''}
        <p class="muted small report-foot">${data.rows.length} row${data.rows.length === 1 ? '' : 's'} · SITEPILOT ChangeOrder</p>
      </div>`,
      mount(root) {
        root.querySelector('#r-print').onclick = () => window.print();
        root.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => exportReport(key, data, b.dataset.x, f)));
        const form = root.querySelector('#rfilters');
        form.onchange = () => { const p = new URLSearchParams(); for (const [k, v] of new FormData(form)) if (v) p.set(k, v); SP.App.go('#/reports/' + key + (p.toString() ? '?' + p : '')); };
        root.querySelector('#rf-clear').onclick = () => SP.App.go('#/reports/' + key);
      },
    };
  };

  SP.Reports = {
    REPORTS, build: (key, f) => REPORTS[key].build(f || {}), exportReport, ticketRegister,
    coRegister(list, format) {
      const ids = new Set(list.map((c) => c.id));
      const data = REPORTS.register.build({});
      const keep = S.cos.filter((c) => ids.has(c.id)).sort((a, b) => (a.number < b.number ? -1 : 1)).map((c) => c.number);
      data.rows = data.rows.filter((r) => keep.includes(r[0]));
      exportReport('register', data, format, {});
    },
    exportTickets(list) { exportReport('tickets', ticketRegister(list), 'xlsx', {}); },
    workbook() {
      const sheets = [];
      for (const [k, R] of Object.entries(REPORTS)) {
        const d = R.build({});
        sheets.push(toSheet(R.title, d, {}));
        if (d.summary) sheets.push(toSheet(d.summary.title, d.summary, {}));
      }
      U.download(`SITEPILOT ChangeOrder reports ${U.today()}.xlsx`, U.xlsx(sheets));
      UI.toast('Excel workbook downloaded');
    },
  };
})(window.SP);
