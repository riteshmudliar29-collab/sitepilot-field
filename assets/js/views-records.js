/* SITEPILOT ChangeOrder - customers and projects */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, e = U.esc, m = U.money;
  const V = (SP.V = SP.V || {});

  /* ================= CUSTOMERS ================= */
  async function editCustomer(c) {
    const isNew = !c;
    c = c || { id: U.uid('cus'), name: '', contact: '', email: '', phone: '', billingAddress: '', projectAddress: '', ref: '', notes: '' };
    return UI.modal({
      title: isNew ? 'New customer' : 'Edit customer', wide: true,
      body: `<form class="form-grid">
        ${UI.field('Customer / general contractor name', 'name', c.name, { required: true, cls: 'span2', placeholder: 'e.g. Hartwell Builders Inc.' })}
        ${UI.field('Contact person', 'contact', c.contact)}
        ${UI.field('Customer reference number', 'ref', c.ref, { placeholder: 'Vendor no., account no.…' })}
        ${UI.field('Email', 'email', c.email, { type: 'email' })}
        ${UI.field('Phone', 'phone', c.phone, { type: 'tel' })}
        ${UI.field('Billing address', 'billingAddress', c.billingAddress, { type: 'textarea', rows: 3 })}
        ${UI.field('Project / site address', 'projectAddress', c.projectAddress, { type: 'textarea', rows: 3 })}
        ${UI.field('Notes', 'notes', c.notes, { type: 'textarea', rows: 2, cls: 'span2' })}
      </form>`,
      actions: [{ label: 'Cancel', value: null }, {
        label: isNew ? 'Add customer' : 'Save changes', kind: 'primary', handler: async (ctx) => {
          const d = UI.formData(ctx.el);
          if (!d.name.trim()) throw new Error('Customer name is required.');
          if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) throw new Error('Email address looks incorrect.');
          if (S.customers.some((x) => x.id !== c.id && x.name.trim().toLowerCase() === d.name.trim().toLowerCase())) throw new Error('A customer with this name already exists.');
          Object.assign(c, { name: d.name.trim(), contact: d.contact.trim(), email: d.email.trim(), phone: d.phone.trim(), billingAddress: d.billingAddress.trim(), projectAddress: d.projectAddress.trim(), ref: d.ref.trim(), notes: d.notes.trim() });
          await Store.save('customers', c);
          await Store.log(`Customer ${c.name} ${isNew ? 'added' : 'updated'}`, '#/customers/' + c.id, c.sample);
          UI.toast(isNew ? 'Customer added' : 'Customer saved');
          return c;
        },
      }],
    });
  }
  V.editCustomer = editCustomer;

  async function deleteCustomer(c) {
    const used = S.projects.filter((p) => p.customerId === c.id);
    if (used.length) return UI.alert('Customer is in use', `<b>${e(c.name)}</b> has ${used.length} project(s). Delete or reassign those projects first.`);
    if (!(await UI.confirm('Delete customer?', `Delete <b>${e(c.name)}</b>? This cannot be undone.`, 'Delete', true))) return false;
    await Store.remove('customers', c.id);
    await Store.log(`Customer ${c.name} deleted`, '', c.sample);
    UI.toast('Customer deleted');
    return true;
  }

  V.customers = () => {
    const q = (SP.App.query.get('q') || '').toLowerCase();
    const rows = S.customers.filter((c) => !q || [c.name, c.contact, c.email, c.phone, c.ref].join(' ').toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      title: 'Customers',
      html: `<div class="page-h"><div><h1>Customers</h1><p class="muted">General contractors, owners and other clients you bill for change orders.</p></div>
        <div class="page-actions"><button class="btn primary" id="cus-new">${UI.icon('plus')} New customer</button></div></div>
        <div class="card">
          <div class="toolbar"><div class="search-in">${UI.icon('search')}<input type="search" id="cus-q" placeholder="Search customers" value="${e(q)}"></div><span class="muted small">${rows.length} of ${S.customers.length}</span></div>
          ${rows.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Customer</th><th>Contact</th><th>Phone</th><th>Email</th><th class="r">Projects</th><th class="r">Approved COs</th><th></th></tr></thead><tbody>
          ${rows.map((c) => {
            const pids = S.projects.filter((p) => p.customerId === c.id).map((p) => p.id);
            const k = SP.metrics(S.cos.filter((x) => pids.includes(x.projectId)), []);
            return `<tr><td><a href="#/customers/${e(c.id)}"><b>${e(c.name)}</b></a> ${UI.sampleTag(c)}${c.ref ? `<br><span class="muted small">Ref ${e(c.ref)}</span>` : ''}</td><td>${e(c.contact)}</td><td class="nowrap">${e(c.phone)}</td><td>${c.email ? `<a href="mailto:${e(c.email)}">${e(c.email)}</a>` : ''}</td><td class="r">${pids.length}</td><td class="r">${m(k.approvedC)}</td>
            <td class="r nowrap"><button class="icon-btn" data-edit="${e(c.id)}" aria-label="Edit">${UI.icon('edit')}</button><button class="icon-btn" data-del="${e(c.id)}" aria-label="Delete">${UI.icon('trash')}</button></td></tr>`;
          }).join('')}</tbody></table></div>` : UI.empty('customer', q ? 'No matching customers' : 'No customers yet', q ? 'Try a different search.' : 'Add the general contractors and owners you work for.', q ? '' : '<button class="btn primary" data-new>Add your first customer</button>')}
        </div>`,
      mount(root) {
        const nw = async () => { if (await editCustomer()) SP.App.route(); };
        root.querySelector('#cus-new').onclick = nw;
        const b = root.querySelector('[data-new]'); if (b) b.onclick = nw;
        root.querySelector('#cus-q').addEventListener('input', U.debounce((ev) => { history.replaceState(null, '', '#/customers?q=' + encodeURIComponent(ev.target.value)); SP.App.route().then(() => { const i = document.getElementById('cus-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 250));
        root.querySelectorAll('[data-edit]').forEach((x) => (x.onclick = async () => { if (await editCustomer(Store.customer(x.dataset.edit))) SP.App.route(); }));
        root.querySelectorAll('[data-del]').forEach((x) => (x.onclick = async () => { if (await deleteCustomer(Store.customer(x.dataset.del))) SP.App.route(); }));
      },
    };
  };

  V.customerView = (id) => {
    const c = Store.customer(id);
    if (!c) throw new Error('Customer not found.');
    const projects = S.projects.filter((p) => p.customerId === c.id);
    const cos = S.cos.filter((x) => projects.some((p) => p.id === x.projectId));
    const k = SP.metrics(cos, S.tickets.filter((t) => projects.some((p) => p.id === t.projectId)));
    return {
      title: c.name,
      html: `<div class="page-h"><div><a class="crumb" href="#/customers">${UI.icon('back')} Customers</a><h1>${e(c.name)} ${UI.sampleTag(c)}</h1><p class="muted">${e(c.contact)}${c.ref ? ' · Ref ' + e(c.ref) : ''}</p></div>
        <div class="page-actions"><button class="btn" id="c-edit">${UI.icon('edit')} Edit</button><button class="btn" id="c-proj">${UI.icon('plus')} New project</button></div></div>
        <section class="kpis small">
          <div class="kpi"><span class="kpi-l">Submitted</span><span class="kpi-v">${m(k.submittedC)}</span></div>
          <div class="kpi good"><span class="kpi-l">Approved</span><span class="kpi-v">${m(k.approvedC)}</span></div>
          <div class="kpi warn"><span class="kpi-l">Pending approval</span><span class="kpi-v">${m(k.pendingC)}</span></div>
          <div class="kpi bad"><span class="kpi-l">Outstanding</span><span class="kpi-v">${m(k.outstandingC)}</span></div>
        </section>
        <section class="grid-2">
          <div class="card"><div class="card-h"><h2>Contact details</h2></div>
            <dl class="dl"><dt>Email</dt><dd>${c.email ? `<a href="mailto:${e(c.email)}">${e(c.email)}</a>` : '—'}</dd><dt>Phone</dt><dd>${e(c.phone || '—')}</dd>
            <dt>Billing address</dt><dd>${U.nl2br(c.billingAddress || '—')}</dd><dt>Project address</dt><dd>${U.nl2br(c.projectAddress || '—')}</dd><dt>Notes</dt><dd>${U.nl2br(c.notes || '—')}</dd></dl></div>
          <div class="card"><div class="card-h"><h2>Projects</h2></div>
            ${projects.length ? `<ul class="results">${projects.map((p) => `<li><a href="#/projects/${e(p.id)}"><b>${e(p.number)}</b> ${e(p.name)}</a> ${UI.pill(p.status)}</li>`).join('')}</ul>` : '<p class="muted">No projects for this customer yet.</p>'}</div>
        </section>
        <div class="card"><div class="card-h"><h2>Change orders</h2></div>${V.coTable(cos)}</div>`,
      mount(root) {
        root.querySelector('#c-edit').onclick = async () => { if (await editCustomer(c)) SP.App.route(); };
        root.querySelector('#c-proj').onclick = async () => { const p = await editProject(null, c.id); if (p) SP.App.go('#/projects/' + p.id); };
      },
    };
  };

  /* ================= PROJECTS ================= */
  async function editProject(p, customerId) {
    const isNew = !p;
    if (!S.customers.length) {
      const ok = await UI.confirm('Add a customer first', 'Every project belongs to a customer. Add the customer now?', 'Add customer');
      if (!ok) return null;
      const c = await editCustomer();
      if (!c) return null;
      customerId = c.id;
    }
    p = p || { id: U.uid('prj'), name: '', number: '', customerId: customerId || '', pm: '', address: '', contractC: 0, contractNo: '', start: '', end: '', description: '', status: 'Active' };
    const custOpts = [['', '— Select customer —'], ...S.customers.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => [c.id, c.name])];
    return UI.modal({
      title: isNew ? 'New project' : 'Edit project', wide: true,
      body: `<form class="form-grid">
        ${UI.field('Project name', 'name', p.name, { required: true, cls: 'span2', placeholder: 'e.g. Riverside Medical Office – Electrical' })}
        ${UI.field('Project number', 'number', p.number, { placeholder: 'e.g. 24-118' })}
        ${UI.field('Customer', 'customerId', p.customerId, { type: 'select', options: custOpts, required: true })}
        ${UI.field('Project manager', 'pm', p.pm)}
        ${UI.field('Status', 'status', p.status, { type: 'select', options: Store.PROJECT_STATUSES })}
        ${UI.field('Original contract value', 'contract', p.contractC ? U.fromCents(p.contractC) : '', { type: 'number', prefix: U.currencySymbol(), min: 0 })}
        ${UI.field('Contract number', 'contractNo', p.contractNo)}
        ${UI.field('Start date', 'start', p.start, { type: 'date' })}
        ${UI.field('Completion date', 'end', p.end, { type: 'date' })}
        ${UI.field('Project address', 'address', p.address, { cls: 'span2' })}
        ${UI.field('Project description', 'description', p.description, { type: 'textarea', rows: 3, cls: 'span2' })}
      </form>`,
      actions: [{ label: 'Cancel', value: null }, {
        label: isNew ? 'Create project' : 'Save changes', kind: 'primary', handler: async (ctx) => {
          const d = UI.formData(ctx.el);
          if (!d.name.trim()) throw new Error('Project name is required.');
          if (!d.customerId) throw new Error('Select the customer for this project.');
          if (U.num(d.contract) < 0) throw new Error('Contract value cannot be negative.');
          if (d.start && d.end && d.end < d.start) throw new Error('Completion date is before the start date.');
          if (d.number.trim() && S.projects.some((x) => x.id !== p.id && x.number && x.number.trim().toLowerCase() === d.number.trim().toLowerCase())) throw new Error('Another project already uses this project number.');
          Object.assign(p, { name: d.name.trim(), number: d.number.trim(), customerId: d.customerId, pm: d.pm.trim(), status: d.status, contractC: U.toCents(d.contract), contractNo: d.contractNo.trim(), start: d.start, end: d.end, address: d.address.trim(), description: d.description.trim() });
          await Store.save('projects', p);
          await Store.log(`Project ${p.name} ${isNew ? 'created' : 'updated'}`, '#/projects/' + p.id, p.sample);
          UI.toast(isNew ? 'Project created' : 'Project saved');
          return p;
        },
      }],
    });
  }
  V.editProject = editProject;

  function projectFin(p) {
    const cos = S.cos.filter((c) => c.projectId === p.id);
    const k = SP.metrics(cos, S.tickets.filter((t) => t.projectId === p.id));
    return { cos, k, revisedC: (p.contractC || 0) + k.approvedC };
  }

  V.projects = () => {
    const st = SP.App.query.get('status') || '';
    const list = S.projects.filter((p) => !st || p.status === st).sort((a, b) => String(b.number).localeCompare(String(a.number)));
    return {
      title: 'Projects',
      html: `<div class="page-h"><div><h1>Projects</h1><p class="muted">Each project keeps its own T&amp;M tickets, change orders and financial history.</p></div>
        <div class="page-actions"><select class="sel" id="p-st"><option value="">All statuses</option>${Store.PROJECT_STATUSES.map((s) => `<option ${s === st ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="btn primary" id="p-new">${UI.icon('plus')} New project</button></div></div>
        ${list.length ? `<div class="proj-grid">${list.map((p) => {
          const f = projectFin(p);
          const cu = Store.customer(p.customerId);
          const pct = p.contractC ? (f.k.approvedC / p.contractC) * 100 : 0;
          return `<a class="card proj-card" href="#/projects/${e(p.id)}">
            <div class="proj-top"><span class="proj-no">${e(p.number || 'No number')}</span>${UI.pill(p.status)} ${UI.sampleTag(p)}</div>
            <h3>${e(p.name)}</h3><p class="muted small">${e(cu ? cu.name : '—')}${p.pm ? ' · PM ' + e(p.pm) : ''}</p>
            <div class="proj-stats"><div><span>Original contract</span><b>${m(p.contractC || 0)}</b></div><div><span>Approved COs</span><b>${m(f.k.approvedC)}</b></div><div><span>Revised contract</span><b>${m(f.revisedC)}</b></div></div>
            <div class="meter"><div style="width:${Math.min(100, pct).toFixed(1)}%"></div></div><p class="muted small">${pct.toFixed(1)}% change order growth · ${f.cos.length} CO${f.cos.length === 1 ? '' : 's'} · ${f.k.pendingTickets} pending ticket${f.k.pendingTickets === 1 ? '' : 's'}</p>
          </a>`;
        }).join('')}</div>` : `<div class="card">${UI.empty('project', 'No projects yet', 'Create a project to start writing T&amp;M tickets and change orders.', '<button class="btn primary" data-new>Create a project</button>')}</div>`}`,
      mount(root) {
        const nw = async () => { const p = await editProject(); if (p) SP.App.go('#/projects/' + p.id); };
        root.querySelector('#p-new').onclick = nw;
        const b = root.querySelector('[data-new]'); if (b) b.onclick = nw;
        root.querySelector('#p-st').onchange = (ev) => SP.App.go('#/projects' + (ev.target.value ? '?status=' + encodeURIComponent(ev.target.value) : ''));
      },
    };
  };

  V.projectView = (id) => {
    const p = Store.project(id);
    if (!p) throw new Error('Project not found.');
    const cu = Store.customer(p.customerId);
    const f = projectFin(p);
    const tickets = S.tickets.filter((t) => t.projectId === p.id);
    return {
      title: p.name,
      html: `<div class="page-h"><div><a class="crumb" href="#/projects">${UI.icon('back')} Projects</a><h1>${e(p.name)} ${UI.sampleTag(p)}</h1><p class="muted">${e(p.number || '')}${cu ? ` · <a href="#/customers/${e(cu.id)}">${e(cu.name)}</a>` : ''} · ${UI.pill(p.status)}</p></div>
        <div class="page-actions"><button class="btn" id="p-edit">${UI.icon('edit')} Edit</button><button class="btn" id="p-del">${UI.icon('trash')} Delete</button><a class="btn" href="#/cos/new/${e(p.id)}">${UI.icon('co')} New change order</a><a class="btn primary" href="#/tickets/new/${e(p.id)}">${UI.icon('plus')} New T&amp;M ticket</a></div></div>
        <section class="kpis">
          <div class="kpi"><span class="kpi-l">Original contract</span><span class="kpi-v">${m(p.contractC || 0)}</span></div>
          <div class="kpi good"><span class="kpi-l">Approved change orders</span><span class="kpi-v">${m(f.k.approvedC)}</span></div>
          <div class="kpi"><span class="kpi-l">Revised contract value</span><span class="kpi-v">${m(f.revisedC)}</span></div>
          <div class="kpi warn"><span class="kpi-l">Pending approval</span><span class="kpi-v">${m(f.k.pendingC)}</span></div>
          <div class="kpi warn"><span class="kpi-l">Approved, unbilled</span><span class="kpi-v">${m(f.k.unbilledC)}</span></div>
          <div class="kpi"><span class="kpi-l">Invoiced</span><span class="kpi-v">${m(f.k.invoicedC)}</span></div>
          <div class="kpi good"><span class="kpi-l">Received</span><span class="kpi-v">${m(f.k.receivedC)}</span></div>
          <div class="kpi bad"><span class="kpi-l">Outstanding</span><span class="kpi-v">${m(f.k.outstandingC)}</span></div>
        </section>
        <div class="card"><div class="card-h"><h2>Change orders <span class="count">${f.cos.length}</span></h2></div>${V.coTable(f.cos)}</div>
        <div class="card"><div class="card-h"><h2>T&amp;M tickets <span class="count">${tickets.length}</span></h2></div>${V.ticketTable(tickets)}</div>
        <div class="card"><div class="card-h"><h2>Project details</h2></div>
          <dl class="dl cols"><dt>Project manager</dt><dd>${e(p.pm || '—')}</dd><dt>Contract number</dt><dd>${e(p.contractNo || '—')}</dd><dt>Start date</dt><dd>${U.date(p.start) || '—'}</dd><dt>Completion date</dt><dd>${U.date(p.end) || '—'}</dd><dt>Address</dt><dd>${e(p.address || '—')}</dd><dt>Description</dt><dd>${U.nl2br(p.description || '—')}</dd></dl></div>`,
      mount(root) {
        root.querySelector('#p-edit').onclick = async () => { if (await editProject(p)) SP.App.route(); };
        root.querySelector('#p-del').onclick = async () => {
          if (f.cos.length || tickets.length) return UI.alert('Project has records', `This project has ${tickets.length} T&amp;M ticket(s) and ${f.cos.length} change order(s). Delete those first, or set the project status to <b>Closed</b> instead.`);
          if (!(await UI.confirm('Delete project?', `Delete <b>${e(p.name)}</b>? This cannot be undone.`, 'Delete', true))) return;
          await Store.remove('projects', p.id);
          await Store.log(`Project ${p.name} deleted`, '', p.sample);
          UI.toast('Project deleted');
          SP.App.go('#/projects');
        };
      },
    };
  };
})(window.SP);
