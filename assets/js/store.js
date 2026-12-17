/* SITEPILOT ChangeOrder - application data model, persistence and business rules */
'use strict';
(function (SP) {
  const U = SP.U, DB = SP.DB;
  const APP_VERSION = '1.0.0';
  const BACKUP_FORMAT = 1;

  const CO_STATUSES = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Rejected', 'Revision Requested', 'Work in Progress', 'Completed', 'Invoiced', 'Paid', 'Cancelled'];
  const APPROVED_FAMILY = ['Approved', 'Work in Progress', 'Completed', 'Invoiced', 'Paid'];
  const PENDING_FAMILY = ['Submitted', 'Under Review', 'Revision Requested'];
  const TICKET_STATUSES = ['Draft', 'Submitted', 'Converted', 'Void'];
  const PROJECT_STATUSES = ['Active', 'Bidding', 'On Hold', 'Completed', 'Closed'];
  const REASONS = ['Customer / GC request', 'Owner design change', 'Unforeseen site condition', 'Emergency work', 'Code or inspection requirement', 'Drawing / specification conflict', 'Schedule acceleration', 'Work by others / damage', 'Other'];
  const PAYMENT_STATUSES = ['Not billable', 'Unbilled', 'Unpaid', 'Partially paid', 'Paid'];

  function defaultSettings() {
    return {
      id: 'settings',
      company: { name: '', address: '', phone: '', email: '', website: '', license: '', logo: '' },
      rates: {
        labourClasses: [
          { name: 'Journeyman Electrician', rate: 98 },
          { name: 'Apprentice Electrician', rate: 62 },
          { name: 'Foreman', rate: 112 },
          { name: 'Master Electrician', rate: 125 },
          { name: 'Project Manager', rate: 135 },
          { name: 'Helper / Laborer', rate: 48 },
        ],
        equipment: [
          { name: 'Scissor lift 19–26 ft', rate: 22 },
          { name: 'Boom lift 40–45 ft', rate: 55 },
          { name: 'Service truck', rate: 28 },
          { name: 'Trencher', rate: 45 },
          { name: 'Hydraulic conduit bender', rate: 18 },
          { name: 'Cable puller / tugger', rate: 35 },
          { name: 'Portable generator', rate: 20 },
        ],
        materialMarkupPct: 15,
        otMult: 1.5,
        dtMult: 2,
        overheadPct: 10,
        profitPct: 10,
        opBase: 'all',
        profitBase: 'direct',
        taxPct: 0,
        taxBase: 'none',
      },
      docs: {
        paymentTerms: 'Net 30 days from invoice date. Approved change order amounts will be added to the next progress billing unless otherwise agreed in writing.',
        exclusions: 'Patching and painting of walls and ceilings.\nAfter-hours work unless listed above.\nPermit and inspection fees unless listed above.\nWork not specifically described in this change order.',
        assumptions: 'Work areas will be accessible and ready during normal working hours.\nPricing is based on current material costs and is valid for the period stated.\nExisting circuits and equipment are in good working order unless noted.',
        validityDays: 30,
        coIntro: 'We are pleased to submit the following change order proposal for additional electrical work outside the original contract scope.',
        tmAck: 'The undersigned acknowledges that the labor, material and equipment listed on this ticket were furnished on the date shown. Signature acknowledges work performed only and is not an approval of pricing unless stated otherwise.',
        footer: 'Thank you for your business.',
        accent: '#1F5BD8',
        showLicense: true,
      },
      numbering: { tmPrefix: 'TM-', tmNext: 1001, coPrefix: 'CO-', coNext: 101 },
      currency: { code: 'USD', locale: 'en-US' },
      sampleCompany: false,
      lastBackup: '',
    };
  }

  const S = (SP.S = { settings: defaultSettings(), workspace: null, customers: [], projects: [], tickets: [], cos: [], activity: [] });
  const COLL = { customers: 'customers', projects: 'projects', tickets: 'tickets', cos: 'cos', activity: 'activity' };

  function mergeSettings(saved) {
    const d = defaultSettings();
    if (!saved) return d;
    return Object.assign(d, saved, {
      company: Object.assign(d.company, saved.company || {}),
      rates: Object.assign(d.rates, saved.rates || {}),
      docs: Object.assign(d.docs, saved.docs || {}),
      numbering: Object.assign(d.numbering, saved.numbering || {}),
      currency: Object.assign(d.currency, saved.currency || {}),
    });
  }

  const Store = (SP.Store = {
    APP_VERSION, CO_STATUSES, APPROVED_FAMILY, PENDING_FAMILY, TICKET_STATUSES, PROJECT_STATUSES, REASONS, PAYMENT_STATUSES,
    defaultSettings,

    async load() {
      const meta = await DB.getAll('meta');
      S.settings = mergeSettings(meta.find((m) => m.id === 'settings'));
      S.workspace = meta.find((m) => m.id === 'workspace') || null;
      for (const k of Object.keys(COLL)) S[k] = (await DB.getAll(COLL[k])) || [];
      S.activity.sort((a, b) => (a.at < b.at ? 1 : -1));
      U.setCurrency(S.settings.currency.code, S.settings.currency.locale);
    },

    async saveSettings() {
      await DB.put('meta', S.settings);
      U.setCurrency(S.settings.currency.code, S.settings.currency.locale);
    },
    async setWorkspace(info) {
      S.workspace = Object.assign({ id: 'workspace', created: U.nowISO() }, S.workspace || {}, info);
      await DB.put('meta', S.workspace);
    },

    /* ---------- generic CRUD ---------- */
    get(coll, id) { return S[coll].find((x) => x.id === id) || null; },
    async save(coll, obj) {
      obj.updated = U.nowISO();
      if (!obj.created) obj.created = obj.updated;
      const i = S[coll].findIndex((x) => x.id === obj.id);
      if (i >= 0) S[coll][i] = obj; else S[coll].push(obj);
      await DB.put(COLL[coll], obj);
      return obj;
    },
    async remove(coll, id) {
      S[coll] = S[coll].filter((x) => x.id !== id);
      await DB.del(COLL[coll], id);
    },
    async log(text, ref, sample) {
      const a = { id: U.uid('act'), at: U.nowISO(), text, ref: ref || '', sample: !!sample };
      S.activity.unshift(a);
      if (S.activity.length > 400) {
        const drop = S.activity.splice(400);
        for (const d of drop) DB.del('activity', d.id).catch(() => {});
      }
      await DB.put('activity', a);
    },

    /* ---------- lookups ---------- */
    project(id) { return Store.get('projects', id); },
    customer(id) { return Store.get('customers', id); },
    customerOfProject(pid) { const p = Store.project(pid); return p ? Store.customer(p.customerId) : null; },
    projectLabel(pid) { const p = Store.project(pid); return p ? (p.number ? p.number + ' · ' : '') + p.name : '—'; },

    /* ---------- numbering ---------- */
    nextNumber(kind) {
      const n = S.settings.numbering;
      const prefix = kind === 'tm' ? n.tmPrefix : n.coPrefix;
      let next = U.num(kind === 'tm' ? n.tmNext : n.coNext) || 1;
      const list = kind === 'tm' ? S.tickets : S.cos;
      const taken = new Set(list.map((x) => String(x.number).toLowerCase()));
      while (taken.has((prefix + next).toLowerCase())) next++;
      return { number: prefix + next, next };
    },
    async consumeNumber(kind, number) {
      const n = S.settings.numbering;
      const prefix = kind === 'tm' ? n.tmPrefix : n.coPrefix;
      if (String(number).startsWith(prefix)) {
        const v = parseInt(String(number).slice(prefix.length), 10);
        if (isFinite(v)) {
          if (kind === 'tm' && v >= n.tmNext) n.tmNext = v + 1;
          if (kind === 'co' && v >= n.coNext) n.coNext = v + 1;
          await Store.saveSettings();
        }
      }
    },
    numberTaken(kind, number, exceptId) {
      const list = kind === 'tm' ? S.tickets : S.cos;
      const k = String(number).trim().toLowerCase();
      return list.some((x) => x.id !== exceptId && String(x.number).trim().toLowerCase() === k);
    },

    /* ---------- defaults for new docs ---------- */
    calcFromSettings() {
      const r = S.settings.rates;
      return { otMult: r.otMult, dtMult: r.dtMult, overheadPct: r.overheadPct, profitPct: r.profitPct, opBase: r.opBase, profitBase: r.profitBase, taxPct: r.taxPct, taxBase: r.taxBase };
    },
    newTicket(projectId) {
      const r = S.settings.rates;
      const cls = r.labourClasses[0] || { name: '', rate: 0 };
      return {
        id: U.uid('tm'), number: Store.nextNumber('tm').number, projectId: projectId || '', date: U.today(),
        location: '', description: '', reason: '', reasonDetail: '', scopeRef: '', requestedBy: '', preparedBy: '', weather: '',
        labour: [{ employee: '', classification: cls.name, workers: 1, reg: 0, ot: 0, dt: 0, rate: cls.rate }],
        materials: [], equipment: [], extras: { freight: 0, rental: 0, disposal: 0, other: 0, otherNote: '' },
        calc: Store.calcFromSettings(), notes: '',
        ack: { checked: false, name: '', title: '', date: '', sig: '' }, supSig: { name: '', date: '', sig: '' },
        status: 'Draft', coId: '',
      };
    },
    newCO(projectId) {
      const d = S.settings.docs;
      return {
        id: U.uid('co'), number: Store.nextNumber('co').number, projectId: projectId || '', date: U.today(),
        title: '', description: '', reason: '', reasonDetail: '', ticketIds: [],
        labour: [], materials: [], equipment: [], extras: { freight: 0, rental: 0, disposal: 0, other: 0, otherNote: '' },
        calc: Store.calcFromSettings(), scheduleDays: 0, scheduleNote: '',
        exclusions: d.exclusions, assumptions: d.assumptions, paymentTerms: d.paymentTerms, validityDays: d.validityDays, notes: '',
        status: 'Draft', history: [{ status: 'Draft', date: U.today(), at: U.nowISO(), note: 'Change order created' }],
        submission: null, approval: null, rejection: null, invoice: null, payments: [],
      };
    },

    /* ---------- tickets → change order ---------- */
    async ticketsToCO(ticketIds) {
      const tickets = ticketIds.map((id) => Store.get('tickets', id)).filter(Boolean);
      if (!tickets.length) throw new Error('Select at least one T&M ticket.');
      const pid = tickets[0].projectId;
      if (tickets.some((t) => t.projectId !== pid)) throw new Error('All tickets must belong to the same project.');
      const co = Store.newCO(pid);
      const first = tickets[0];
      co.calc = U.clone(first.calc || Store.calcFromSettings());
      co.title = tickets.length === 1 ? (first.description || '').split('\n')[0].slice(0, 90) : `Additional work per T&M tickets ${tickets.map((t) => t.number).join(', ')}`;
      co.description = tickets.map((t) => (tickets.length > 1 ? `${t.number} (${U.date(t.date)}): ` : '') + (t.description || '') + (t.location ? `\nLocation: ${t.location}` : '')).join('\n\n');
      co.reason = first.reason;
      co.reasonDetail = tickets.map((t) => t.reasonDetail).filter(Boolean).join(' ');
      co.ticketIds = tickets.map((t) => t.id);
      const tag = (t) => (tickets.length > 1 ? ` [${t.number}]` : '');
      const ex = { freight: 0, rental: 0, disposal: 0, other: 0, otherNote: '' };
      for (const t of tickets) {
        for (const l of t.labour || []) co.labour.push(Object.assign(U.clone(l), { employee: (l.employee || '') + tag(t) }));
        for (const m of t.materials || []) co.materials.push(Object.assign(U.clone(m), { desc: (m.desc || '') + tag(t) }));
        for (const e of t.equipment || []) co.equipment.push(Object.assign(U.clone(e), { desc: (e.desc || '') + tag(t) }));
        const te = t.extras || {};
        for (const k of ['freight', 'rental', 'disposal', 'other']) ex[k] = U.fromCents(U.toCents(ex[k]) + U.toCents(te[k]));
        if (te.otherNote) ex.otherNote = [ex.otherNote, te.otherNote].filter(Boolean).join('; ');
      }
      co.extras = ex;
      co.sample = tickets.every((t) => t.sample);
      const sameCalc = tickets.every((t) => JSON.stringify(t.calc) === JSON.stringify(first.calc));
      co.notes = sameCalc ? '' : 'Note: source tickets used different pricing settings; the settings of the first ticket were applied. Review before submitting.';
      const { number } = Store.nextNumber('co');
      co.number = number;
      await Store.save('cos', co);
      await Store.consumeNumber('co', number);
      for (const t of tickets) { t.status = 'Converted'; t.coId = co.id; await Store.save('tickets', t); }
      await Store.log(`Change order ${co.number} created from ${tickets.map((t) => t.number).join(', ')}`, '#/cos/' + co.id, co.sample);
      return co;
    },
    async deleteCO(id) {
      const co = Store.get('cos', id);
      if (!co) return;
      for (const t of S.tickets.filter((t) => t.coId === id)) { t.coId = ''; t.status = 'Submitted'; await Store.save('tickets', t); }
      await Store.removeFiles(id);
      await Store.remove('cos', id);
      await Store.log(`Change order ${co.number} deleted`, '', co.sample);
    },
    async deleteTicket(id) {
      const t = Store.get('tickets', id);
      if (!t) return;
      for (const co of S.cos.filter((c) => (c.ticketIds || []).includes(id))) { co.ticketIds = co.ticketIds.filter((x) => x !== id); await Store.save('cos', co); }
      await Store.removeFiles(id);
      await Store.remove('tickets', id);
      await Store.log(`T&M ticket ${t.number} deleted`, '', t.sample);
    },

    /* ---------- change order financials ---------- */
    coFin(co) {
      const proposedC = SP.Calc.compute(co).t.grandC;
      const approvedFamily = APPROVED_FAMILY.includes(co.status);
      const approvedC = approvedFamily && co.approval ? Math.round(co.approval.amountC || 0) : 0;
      const invoicedC = approvedFamily && co.invoice ? Math.round(co.invoice.amountC || 0) : 0;
      const receivedC = (co.payments || []).reduce((s, p) => s + Math.round(p.amountC || 0), 0);
      const outstandingC = Math.max(0, invoicedC - receivedC);
      const unbilledC = approvedFamily ? Math.max(0, approvedC - invoicedC) : 0;
      let paymentStatus;
      if (!approvedFamily) paymentStatus = 'Not billable';
      else if (!invoicedC) paymentStatus = 'Unbilled';
      else if (receivedC >= invoicedC) paymentStatus = 'Paid';
      else if (receivedC > 0) paymentStatus = 'Partially paid';
      else paymentStatus = 'Unpaid';
      const submitted = co.status !== 'Draft' && co.status !== 'Cancelled';
      return { proposedC, approvedC, invoicedC, receivedC, outstandingC, unbilledC, paymentStatus, approvedFamily, submitted,
        pending: PENDING_FAMILY.includes(co.status), rejected: co.status === 'Rejected' };
    },
    ticketTotal(t) { return SP.Calc.compute(t).t.grandC; },

    /**
     * Change status. `info` carries the user-entered details for the new status.
     * Approval is NEVER set automatically - the user must enter approver, date and amount.
     */
    async setStatus(co, status, info) {
      info = info || {};
      if (!CO_STATUSES.includes(status)) throw new Error('Unknown status');
      const date = info.date || U.today();
      if (!U.validDate(date)) throw new Error('Enter a valid date.');
      const fin = Store.coFin(co);
      if (status === 'Submitted') co.submission = { date, to: info.to || '' };
      if (status === 'Approved') {
        if (!String(info.by || '').trim()) throw new Error('Enter the name of the person who approved this change order.');
        const amt = U.toCents(info.amount);
        if (!(amt > 0)) throw new Error('Enter the approved amount (must be greater than zero).');
        co.approval = { date, by: String(info.by).trim(), amountC: amt, ref: info.ref || '' };
      }
      if (['Work in Progress', 'Completed', 'Invoiced', 'Paid'].includes(status) && !(co.approval && co.approval.amountC > 0)) {
        throw new Error('Record the approval (approver, date and approved amount) before moving to "' + status + '".');
      }
      if (status === 'Rejected') {
        if (!String(info.reason || '').trim()) throw new Error('Enter the rejection reason.');
        co.rejection = { date, reason: String(info.reason).trim() };
      }
      if (status === 'Invoiced') {
        if (!String(info.invoiceNo || '').trim()) throw new Error('Enter the invoice number.');
        const amt = U.toCents(info.amount);
        if (!(amt > 0)) throw new Error('Enter the invoice amount.');
        co.invoice = { number: String(info.invoiceNo).trim(), date, dueDate: info.dueDate || '', amountC: amt };
      }
      if (status === 'Paid') {
        if (!co.invoice) throw new Error('Record the invoice before marking this change order as paid.');
        if (fin.receivedC < co.invoice.amountC && !info.force) throw new Error('Payments received are less than the invoice amount. Record the remaining payment first.');
      }
      const prev = co.status;
      co.status = status;
      co.history = co.history || [];
      co.history.push({ status, date, at: U.nowISO(), note: info.note || '' , from: prev });
      await Store.save('cos', co);
      await Store.log(`${co.number} status changed from ${prev} to ${status}`, '#/cos/' + co.id, co.sample);
      return co;
    },
    async addPayment(co, p) {
      if (!co.invoice) throw new Error('Record an invoice before recording payments.');
      const amt = U.toCents(p.amount);
      if (!(amt > 0)) throw new Error('Enter a payment amount greater than zero.');
      if (!U.validDate(p.date)) throw new Error('Enter a valid payment date.');
      const fin = Store.coFin(co);
      if (amt > fin.outstandingC) throw new Error(`Payment is more than the outstanding balance (${U.money(fin.outstandingC)}).`);
      co.payments = co.payments || [];
      co.payments.push({ id: U.uid('pay'), date: p.date, amountC: amt, method: p.method || '', ref: p.ref || '' });
      co.history.push({ status: co.status, date: p.date, at: U.nowISO(), note: `Payment received ${U.money(amt)}${p.ref ? ' (ref ' + p.ref + ')' : ''}` });
      await Store.save('cos', co);
      await Store.log(`Payment of ${U.money(amt)} recorded on ${co.number}`, '#/cos/' + co.id, co.sample);
      return co;
    },
    async removePayment(co, pid) {
      const p = (co.payments || []).find((x) => x.id === pid);
      if (!p) return;
      co.payments = co.payments.filter((x) => x.id !== pid);
      co.history.push({ status: co.status, date: U.today(), at: U.nowISO(), note: `Payment of ${U.money(p.amountC)} removed` });
      await Store.save('cos', co);
      await Store.log(`Payment of ${U.money(p.amountC)} removed from ${co.number}`, '#/cos/' + co.id, co.sample);
    },

    /* ---------- files (photos / documents) ---------- */
    async filesFor(owner) { return (await DB.getAll('files')).filter((f) => f.owner === owner).sort((a, b) => (a.created < b.created ? -1 : 1)); },
    async addFile(owner, f) { const rec = Object.assign({ id: U.uid('file'), owner, created: U.nowISO() }, f); await DB.put('files', rec); return rec; },
    async removeFile(id) { await DB.del('files', id); },
    async removeFiles(owner) { for (const f of await Store.filesFor(owner)) await DB.del('files', f.id); },

    /* ---------- backup / restore ---------- */
    async exportData() {
      const data = {};
      for (const s of DB.STORES) data[s] = await DB.getAll(s);
      return { app: 'SITEPILOT ChangeOrder', format: BACKUP_FORMAT, version: APP_VERSION, exported: U.nowISO(), data };
    },
    validateBackup(obj) {
      if (!obj || typeof obj !== 'object') throw new Error('This file is not a SITEPILOT backup.');
      if (obj.app !== 'SITEPILOT ChangeOrder' || !obj.data) throw new Error('This file is not a SITEPILOT ChangeOrder backup.');
      if (U.num(obj.format) > BACKUP_FORMAT) throw new Error('This backup was made by a newer version of SITEPILOT ChangeOrder. Please update the app.');
      const d = obj.data, clean = {};
      for (const s of DB.STORES) {
        const arr = d[s] || [];
        if (!Array.isArray(arr)) throw new Error(`Backup section "${s}" is damaged.`);
        clean[s] = arr.filter((o) => o && typeof o === 'object' && typeof o.id === 'string' && o.id.length < 200);
      }
      for (const f of clean.files) {
        if (typeof f.data !== 'string' || !/^data:[\w.+\-/]+;base64,/.test(f.data)) throw new Error('A file attachment in the backup is damaged.');
      }
      return clean;
    },
    async restore(obj) {
      const clean = Store.validateBackup(obj);
      await DB.replaceAll(clean);
      await Store.load();
    },
    async eraseAll() {
      const empty = {};
      for (const s of DB.STORES) empty[s] = [];
      await DB.replaceAll(empty);
      await Store.load();
    },
    async removeSample() {
      const keep = (arr) => arr.filter((x) => !x.sample);
      const sampleOwners = new Set([...S.tickets, ...S.cos].filter((x) => x.sample).map((x) => x.id));
      const data = await Store.exportData();
      const d = data.data;
      d.customers = keep(d.customers); d.projects = keep(d.projects); d.tickets = keep(d.tickets); d.cos = keep(d.cos); d.activity = keep(d.activity);
      d.files = d.files.filter((f) => !sampleOwners.has(f.owner));
      const settings = d.meta.find((m) => m.id === 'settings');
      if (settings && settings.sampleCompany) {
        settings.company = defaultSettings().company;
        settings.sampleCompany = false;
        settings.numbering = defaultSettings().numbering;
      }
      await DB.replaceAll(d);
      await Store.load();
    },
    hasSample() { return [S.customers, S.projects, S.tickets, S.cos].some((a) => a.some((x) => x.sample)); },
    hasRealData() { return [S.customers, S.projects, S.tickets, S.cos].some((a) => a.some((x) => !x.sample)); },
  });
})(window.SP);
