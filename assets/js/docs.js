/* SITEPILOT ChangeOrder - printable business documents (T&M ticket, change order proposal, blank forms) */
'use strict';
(function (SP) {
  const U = SP.U, S = SP.S, Store = SP.Store, C = SP.Calc;
  const e = U.esc, m = U.money;

  function companyBlock() {
    const c = S.settings.company, d = S.settings.docs;
    const logo = c.logo ? `<img class="doc-logo" src="${e(c.logo)}" alt="">` : `<div class="doc-logo-text">${e(c.name || '[Your Company Name]')}</div>`;
    return `<div class="doc-head">
      <div class="doc-brand">${logo}</div>
      <div class="doc-company">
        <strong>${e(c.name || '[Your Company Name]')}</strong><br>
        ${U.nl2br(c.address || '[Address]')}<br>
        ${c.name ? [c.phone, c.email].filter(Boolean).map(e).join(' · ') : '[Phone] · [Email]'}${c.website ? '<br>' + e(c.website) : ''}
        ${c.license && d.showLicense ? '<br><span class="muted">' + e(c.license) + '</span>' : ''}
      </div>
    </div>`;
  }
  const accentStyle = () => `--doc-accent:${/^#[0-9a-f]{3,8}$/i.test(S.settings.docs.accent || '') ? S.settings.docs.accent : '#1F5BD8'}`;
  const watermark = (doc) => (doc && doc.sample ? '<div class="doc-watermark">SAMPLE</div>' : '');
  const kv = (pairs) => `<table class="doc-kv">${pairs.map(([k, v]) => `<tr><th>${e(k)}</th><td>${v}</td></tr>`).join('')}</table>`;

  function lineTables(doc, r, opts) {
    opts = opts || {};
    const c = r.cfg;
    let h = '';
    if ((doc.labour || []).length) {
      h += `<h3 class="doc-h3">Labor</h3><table class="doc-table"><thead><tr><th>Employee / crew</th><th>Classification</th><th class="r">Workers</th><th class="r">Reg hrs</th><th class="r">OT hrs</th><th class="r">DT hrs</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead><tbody>
      ${doc.labour.map((l, i) => `<tr><td>${e(l.employee)}</td><td>${e(l.classification)}</td><td class="r">${U.fmtNum(l.workers)}</td><td class="r">${U.fmtNum(l.reg)}</td><td class="r">${U.fmtNum(l.ot)}</td><td class="r">${U.fmtNum(l.dt)}</td><td class="r">${m(U.toCents(l.rate))}</td><td class="r">${m(r.labour[i].totalC)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="7">Labor total &nbsp;<span class="muted">(Regular ${m(r.t.labourRegC)} · OT ×${U.fmtNum(c.otMult)} ${m(r.t.labourOtC)} · DT ×${U.fmtNum(c.dtMult)} ${m(r.t.labourDtC)})</span></td><td class="r">${m(r.t.labourC)}</td></tr></tfoot></table>`;
    }
    if ((doc.materials || []).length) {
      h += `<h3 class="doc-h3">Material</h3><table class="doc-table"><thead><tr><th>Description</th><th class="r">Qty</th><th>Unit</th><th class="r">Unit price</th><th class="r">Cost</th><th class="r">Markup</th><th class="r">Extended</th></tr></thead><tbody>
      ${doc.materials.map((x, i) => `<tr><td>${e(x.desc)}</td><td class="r">${U.fmtNum(x.qty)}</td><td>${e(x.unit)}</td><td class="r">${U.fmtPrice(x.unitPrice)}</td><td class="r">${m(r.materials[i].costC)}</td><td class="r">${U.fmtNum(x.markupPct)}%</td><td class="r">${m(r.materials[i].totalC)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="6">Material total &nbsp;<span class="muted">(Cost ${m(r.t.materialCostC)} + markup ${m(r.t.materialMarkupC)})</span></td><td class="r">${m(r.t.materialC)}</td></tr></tfoot></table>`;
    }
    if ((doc.equipment || []).length) {
      h += `<h3 class="doc-h3">Equipment</h3><table class="doc-table"><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Hours</th><th class="r">Hourly rate</th><th class="r">Amount</th></tr></thead><tbody>
      ${doc.equipment.map((x, i) => `<tr><td>${e(x.desc)}</td><td class="r">${U.fmtNum(x.qty)}</td><td class="r">${U.fmtNum(x.hours)}</td><td class="r">${m(U.toCents(x.rate))}</td><td class="r">${m(r.equipment[i].totalC)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="4">Equipment total</td><td class="r">${m(r.t.equipmentC)}</td></tr></tfoot></table>`;
    }
    if (r.t.extrasC) {
      const x = r.extras;
      const rows = [['Freight', x.freightC], ['Rental charges', x.rentalC], ['Disposal', x.disposalC], ['Other' + (doc.extras && doc.extras.otherNote ? ' – ' + doc.extras.otherNote : ''), x.otherC]].filter((z) => z[1]);
      h += `<h3 class="doc-h3">Other costs</h3><table class="doc-table"><tbody>${rows.map(([k, v]) => `<tr><td>${e(k)}</td><td class="r">${m(v)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Other costs total</td><td class="r">${m(r.t.extrasC)}</td></tr></tfoot></table>`;
    }
    if (!h && !opts.quiet) h = '<p class="muted">No cost lines entered.</p>';
    return h;
  }

  function totalsBox(r, label) {
    const c = r.cfg, t = r.t;
    const row = (k, v, cls) => `<tr class="${cls || ''}"><td>${k}</td><td class="r">${m(v)}</td></tr>`;
    return `<table class="doc-totals">
      ${row('Labor', t.labourC)}${row('Material (incl. markup)', t.materialC)}${row('Equipment', t.equipmentC)}${t.extrasC ? row('Other costs', t.extrasC) : ''}
      ${row('Direct cost', t.directC, 'sub')}
      ${c.overheadPct ? row(`Overhead (${U.fmtNum(c.overheadPct)}%)`, t.overheadC) : ''}
      ${c.profitPct ? row(`Profit (${U.fmtNum(c.profitPct)}%)`, t.profitC) : ''}
      ${row('Subtotal', t.subtotalC, 'sub')}
      ${c.taxBase !== 'none' ? row(`Tax (${U.fmtNum(c.taxPct)}% on ${c.taxBase === 'materials' ? 'materials' : 'subtotal'})`, t.taxC) : ''}
      <tr class="grand"><td>${e(label || 'Total')}</td><td class="r">${m(t.grandC)}</td></tr>
    </table>`;
  }

  function sigBox(title, name, date, sig, sub) {
    return `<div class="doc-sig">
      <div class="doc-sig-line">${sig ? `<img src="${e(sig)}" alt="signature">` : ''}</div>
      <div class="doc-sig-meta"><span>${e(title)}${name ? ': <strong>' + e(name) + '</strong>' : ''}</span><span>Date: ${date ? e(U.date(date)) : '____________'}</span></div>
      ${sub ? `<div class="doc-sig-sub">${e(sub)}</div>` : ''}
    </div>`;
  }

  function ticket(t, files) {
    const p = Store.project(t.projectId) || {}, cu = Store.customerOfProject(t.projectId) || {};
    const r = C.compute(t);
    const photos = (files || []).filter((f) => f.kind === 'photo');
    const docs = (files || []).filter((f) => f.kind !== 'photo');
    return `<div class="doc" style="${accentStyle()}">${watermark(t)}
      ${companyBlock()}
      <div class="doc-titlebar"><div><div class="doc-kicker">Time &amp; Material Ticket</div><div class="doc-title">${e(t.number)}</div></div>
        <div class="doc-status">${e(t.status === 'Converted' ? 'Submitted' : t.status)}</div></div>
      <div class="doc-grid2">
        ${kv([['Project', e(p.name || '—')], ['Project no.', e(p.number || '—')], ['Customer', e(cu.name || '—')], ['Work location', e(t.location || '—')]])}
        ${kv([['Work date', e(U.date(t.date))], ['Requested by', e(t.requestedBy || '—')], ['Prepared by', e(t.preparedBy || '—')], ['Weather', e(t.weather || '—')]])}
      </div>
      <h3 class="doc-h3">Description of work</h3><p class="doc-p">${U.nl2br(t.description || '—')}</p>
      <div class="doc-grid2 tight">
        <div><h3 class="doc-h3">Reason for additional work</h3><p class="doc-p">${e(t.reason || '—')}${t.reasonDetail ? '<br>' + U.nl2br(t.reasonDetail) : ''}</p></div>
        <div><h3 class="doc-h3">Original contract scope reference</h3><p class="doc-p">${U.nl2br(t.scopeRef || '—')}</p></div>
      </div>
      ${lineTables(t, r)}
      <div class="doc-bottom">
        <div class="doc-notes">${t.notes ? `<h3 class="doc-h3">Notes</h3><p class="doc-p">${U.nl2br(t.notes)}</p>` : ''}
          ${docs.length ? `<h3 class="doc-h3">Supporting documents</h3><ul class="doc-list">${docs.map((f) => `<li>${e(f.name)}</li>`).join('')}</ul>` : ''}
          ${photos.length ? `<p class="doc-p muted">${photos.length} photograph${photos.length > 1 ? 's' : ''} attached (see photo page).</p>` : ''}
        </div>
        ${totalsBox(r, 'T&M ticket total')}
      </div>
      <div class="doc-ack"><strong>Customer acknowledgement.</strong> ${e(S.settings.docs.tmAck)}</div>
      <div class="doc-sigs">
        ${sigBox('Customer representative', t.ack && t.ack.name, t.ack && t.ack.date, t.ack && t.ack.sig, t.ack && t.ack.title)}
        ${sigBox('Supervisor', t.supSig && t.supSig.name, t.supSig && t.supSig.date, t.supSig && t.supSig.sig, S.settings.company.name)}
      </div>
      <div class="doc-foot">${e(S.settings.company.name || '')} · ${e(t.number)} · Generated with SITEPILOT ChangeOrder</div>
    </div>
    ${photos.length ? `<div class="doc doc-photos" style="${accentStyle()}">${watermark(t)}<div class="doc-titlebar"><div><div class="doc-kicker">Photographs</div><div class="doc-title">${e(t.number)}</div></div></div>
      <div class="photo-grid">${photos.map((f) => `<figure><img src="${e(f.data)}" alt=""><figcaption>${e(f.caption || f.name)}</figcaption></figure>`).join('')}</div></div>` : ''}`;
  }

  function co(c) {
    const p = Store.project(c.projectId) || {}, cu = Store.customerOfProject(c.projectId) || {};
    const r = C.compute(c), d = S.settings.docs;
    const tks = (c.ticketIds || []).map((id) => Store.get('tickets', id)).filter(Boolean);
    const lines = (s) => String(s || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    const validUntil = U.addDays(c.date, U.num(c.validityDays) || 30);
    return `<div class="doc" style="${accentStyle()}">${watermark(c)}
      ${companyBlock()}
      <div class="doc-titlebar"><div><div class="doc-kicker">Change Order Proposal</div><div class="doc-title">${e(c.number)}</div></div>
        <div class="doc-amount"><span>Proposed amount</span><strong>${m(r.t.grandC)}</strong></div></div>
      <div class="doc-grid2">
        <div><div class="doc-label">Prepared for</div><p class="doc-p"><strong>${e(cu.name || '—')}</strong><br>${cu.contact ? e(cu.contact) + '<br>' : ''}${U.nl2br(cu.billingAddress || '')}${cu.email ? '<br>' + e(cu.email) : ''}${cu.phone ? ' · ' + e(cu.phone) : ''}</p></div>
        ${kv([['Date', e(U.dateLong(c.date))], ['Project', e(p.name || '—')], ['Project no.', e(p.number || '—')], ['Contract no.', e(p.contractNo || '—')], ['Customer ref.', e(cu.ref || '—')], ['Valid until', e(U.dateLong(validUntil))]])}
      </div>
      <p class="doc-p">${e(d.coIntro)}</p>
      <h3 class="doc-h3">${e(c.title || 'Description of additional work')}</h3>
      <p class="doc-p">${U.nl2br(c.description || '—')}</p>
      <div class="doc-grid2 tight">
        <div><h3 class="doc-h3">Reason for change</h3><p class="doc-p">${e(c.reason || '—')}${c.reasonDetail ? '<br>' + U.nl2br(c.reasonDetail) : ''}</p></div>
        <div><h3 class="doc-h3">Schedule impact</h3><p class="doc-p">${U.num(c.scheduleDays) ? `<strong>${U.fmtNum(c.scheduleDays)} working day${U.num(c.scheduleDays) === 1 ? '' : 's'}</strong> added.` : '<strong>No time extension requested.</strong>'}${c.scheduleNote ? '<br>' + U.nl2br(c.scheduleNote) : ''}</p></div>
      </div>
      ${tks.length ? `<p class="doc-p muted">Supporting T&amp;M ticket${tks.length > 1 ? 's' : ''}: ${tks.map((t) => e(t.number) + ' (' + U.date(t.date) + ')').join(', ')}</p>` : ''}
      <h2 class="doc-h2">Cost breakdown</h2>
      ${lineTables(c, r)}
      <div class="doc-bottom">
        <div class="doc-notes">
          ${lines(c.exclusions).length ? `<h3 class="doc-h3">Exclusions</h3><ul class="doc-list">${lines(c.exclusions).map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}
          ${lines(c.assumptions).length ? `<h3 class="doc-h3">Assumptions &amp; qualifications</h3><ul class="doc-list">${lines(c.assumptions).map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}
        </div>
        ${totalsBox(r, 'Total proposed amount')}
      </div>
      <h3 class="doc-h3">Payment terms</h3><p class="doc-p">${U.nl2br(c.paymentTerms || d.paymentTerms)}</p>
      ${c.notes ? `<h3 class="doc-h3">Notes</h3><p class="doc-p">${U.nl2br(c.notes)}</p>` : ''}
      <div class="doc-approve">
        <div class="doc-approve-head">Customer approval</div>
        <p class="doc-p small">By signing below, the customer authorizes ${e(S.settings.company.name || 'the contractor')} to perform the work described in change order ${e(c.number)} for the amount of <strong>${m(r.t.grandC)}</strong>${U.num(c.scheduleDays) ? ` with a contract time extension of ${U.fmtNum(c.scheduleDays)} working day(s)` : ''}. This change order becomes part of the contract when signed by both parties.</p>
        <div class="doc-sigs">
          <div class="doc-sig"><div class="doc-sig-line"></div><div class="doc-sig-meta"><span>Accepted by (signature)</span><span>Date: ____________</span></div><div class="doc-sig-sub">Printed name &amp; title: ________________________________</div></div>
          <div class="doc-sig"><div class="doc-sig-line"></div><div class="doc-sig-meta"><span>${e(S.settings.company.name || 'Contractor')}</span><span>Date: ____________</span></div><div class="doc-sig-sub">Printed name &amp; title: ________________________________</div></div>
        </div>
        <p class="doc-p small">Customer change order / PO no.: ______________________</p>
      </div>
      <div class="doc-foot">${e(d.footer || '')} · ${e(c.number)} · Generated with SITEPILOT ChangeOrder</div>
    </div>`;
  }

  function blankTicket() {
    const rows = (n, cols) => Array.from({ length: n }, () => `<tr>${'<td>&nbsp;</td>'.repeat(cols)}</tr>`).join('');
    return `<div class="doc blank" style="${accentStyle()}">
      ${companyBlock()}
      <div class="doc-titlebar"><div><div class="doc-kicker">Time &amp; Material Ticket</div><div class="doc-title">No. ____________</div></div><div class="doc-status">Field copy</div></div>
      <table class="doc-form"><tr><th>Project</th><td></td><th>Project no.</th><td></td></tr><tr><th>Customer</th><td></td><th>Work date</th><td></td></tr><tr><th>Location</th><td></td><th>Requested by</th><td></td></tr><tr><th>Prepared by</th><td></td><th>Weather</th><td></td></tr></table>
      <h3 class="doc-h3">Description of work &amp; reason</h3><div class="doc-box lines3"></div>
      <h3 class="doc-h3">Labor</h3><table class="doc-table grid"><thead><tr><th>Employee</th><th>Classification</th><th>Workers</th><th>Reg hrs</th><th>OT hrs</th><th>DT hrs</th></tr></thead><tbody>${rows(5, 6)}</tbody></table>
      <h3 class="doc-h3">Material</h3><table class="doc-table grid"><thead><tr><th style="width:55%">Description</th><th>Qty</th><th>Unit</th><th>Notes</th></tr></thead><tbody>${rows(5, 4)}</tbody></table>
      <h3 class="doc-h3">Equipment</h3><table class="doc-table grid"><thead><tr><th style="width:55%">Description</th><th>Qty</th><th>Hours</th><th>Notes</th></tr></thead><tbody>${rows(2, 4)}</tbody></table>
      <div class="doc-ack"><strong>Customer acknowledgement.</strong> ${e(S.settings.docs.tmAck)}</div>
      <div class="doc-sigs">${sigBox('Customer representative', '', '', '', 'Printed name & title: ______________________')}${sigBox('Supervisor', '', '', '', 'Printed name: ______________________')}</div>
      <div class="doc-foot">Enter this ticket into SITEPILOT ChangeOrder for pricing · ${e(S.settings.company.name || '')}</div>
    </div>`;
  }

  function blankCO() {
    const rows = (n, cols) => Array.from({ length: n }, () => `<tr>${'<td>&nbsp;</td>'.repeat(cols)}</tr>`).join('');
    return `<div class="doc blank" style="${accentStyle()}">
      ${companyBlock()}
      <div class="doc-titlebar"><div><div class="doc-kicker">Change Order Proposal</div><div class="doc-title">No. ____________</div></div><div class="doc-amount"><span>Proposed amount</span><strong>$ ____________</strong></div></div>
      <table class="doc-form"><tr><th>Prepared for</th><td></td><th>Date</th><td></td></tr><tr><th>Project</th><td></td><th>Project no.</th><td></td></tr><tr><th>Contract no.</th><td></td><th>Customer ref.</th><td></td></tr></table>
      <h3 class="doc-h3">Description of additional work</h3><div class="doc-box lines4"></div>
      <div class="doc-grid2 tight"><div><h3 class="doc-h3">Reason for change</h3><div class="doc-box lines2"></div></div><div><h3 class="doc-h3">Schedule impact</h3><div class="doc-box lines2"></div></div></div>
      <h3 class="doc-h3">Cost breakdown</h3><table class="doc-table grid"><thead><tr><th style="width:50%">Item</th><th>Qty / hours</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${rows(9, 4)}</tbody></table>
      <table class="doc-totals blank-totals"><tr><td>Direct cost</td><td></td></tr><tr><td>Overhead</td><td></td></tr><tr><td>Profit</td><td></td></tr><tr><td>Tax</td><td></td></tr><tr class="grand"><td>Total</td><td></td></tr></table>
      <h3 class="doc-h3">Exclusions, assumptions &amp; payment terms</h3><div class="doc-box lines3"></div>
      <div class="doc-approve"><div class="doc-approve-head">Customer approval</div>
      <div class="doc-sigs">${sigBox('Accepted by', '', '', '', 'Printed name & title: ______________________')}${sigBox(S.settings.company.name || 'Contractor', '', '', '', 'Printed name & title: ______________________')}</div></div>
    </div>`;
  }

  SP.Docs = { ticket, co, blankTicket, blankCO, lineTables, totalsBox };
})(window.SP);
