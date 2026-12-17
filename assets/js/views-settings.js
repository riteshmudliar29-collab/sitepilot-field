/* SITEPILOT ChangeOrder - settings and backup/data management */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, e = U.esc;
  const V = (SP.V = SP.V || {});

  const TABS = [['company', 'Company'], ['rates', 'Rates & pricing'], ['documents', 'Documents'], ['numbering', 'Numbering & currency']];

  V.settings = (tab) => {
    tab = TABS.some((t) => t[0] === tab) ? tab : 'company';
    const st = U.clone(S.settings);
    const c = st.company, r = st.rates, d = st.docs, n = st.numbering, cur = st.currency;
    const listRows = (kind, arr) => arr.map((x, i) => `<div class="rate-row"><input type="text" data-l="${kind}.${i}.name" value="${e(x.name)}" placeholder="Name" aria-label="Name"><div class="affix"><span>${U.currencySymbol()}</span><input type="number" step="any" min="0" data-l="${kind}.${i}.rate" value="${e(x.rate)}" aria-label="Hourly rate"><span>/hr</span></div><button type="button" class="icon-btn" data-rml="${kind}.${i}" aria-label="Remove">${UI.icon('trash')}</button></div>`).join('');
    let body = '';
    if (tab === 'company') body = `<div class="card"><div class="card-h"><h2>Company profile</h2><span class="muted small">Shown on every PDF document.</span></div>
      <div class="logo-row"><div class="logo-box" id="logo-box">${c.logo ? `<img src="${e(c.logo)}" alt="Company logo">` : '<span class="muted small">No logo</span>'}</div>
        <div><label class="btn sm">${UI.icon('upload')} Upload logo<input type="file" id="logo-in" accept="image/png,image/jpeg,image/webp" hidden></label> ${c.logo ? '<button type="button" class="btn sm ghost" id="logo-rm">Remove</button>' : ''}<p class="muted small">PNG or JPG. A wide logo on a white or transparent background works best.</p></div></div>
      <div class="form-grid">
        ${UI.field('Company name', 'company.name', c.name, { required: true, cls: 'span2' })}
        ${UI.field('Business address', 'company.address', c.address, { type: 'textarea', rows: 3, cls: 'span2', placeholder: 'Street\nCity, State ZIP' })}
        ${UI.field('Phone', 'company.phone', c.phone, { type: 'tel' })}
        ${UI.field('Email', 'company.email', c.email, { type: 'email' })}
        ${UI.field('Website', 'company.website', c.website)}
        ${UI.field('Contractor license information (optional)', 'company.license', c.license, { placeholder: 'e.g. State Electrical Contractor Lic. #12345' })}
      </div></div>`;
    if (tab === 'rates') body = `<div class="card"><div class="card-h"><h2>Labor classifications &amp; billing rates</h2><span class="muted small">Straight-time hourly billing rates. OT/DT use the multipliers below.</span></div>
        <div id="lab-list">${listRows('labourClasses', r.labourClasses)}</div><button type="button" class="btn sm ghost" data-addl="labourClasses">${UI.icon('plus')} Add classification</button></div>
      <div class="card"><div class="card-h"><h2>Overtime &amp; markups</h2></div><div class="form-grid">
        ${UI.field('Overtime multiplier', 'rates.otMult', r.otMult, { type: 'number', suffix: '× rate', min: 0, hint: 'Typical: 1.5' })}
        ${UI.field('Double-time multiplier', 'rates.dtMult', r.dtMult, { type: 'number', suffix: '× rate', min: 0, hint: 'Typical: 2.0' })}
        ${UI.field('Default material markup', 'rates.materialMarkupPct', r.materialMarkupPct, { type: 'number', suffix: '%', min: 0 })}
        <div></div>
        ${UI.field('Overhead', 'rates.overheadPct', r.overheadPct, { type: 'number', suffix: '%', min: 0 })}
        ${UI.field('Profit', 'rates.profitPct', r.profitPct, { type: 'number', suffix: '%', min: 0 })}
        ${UI.field('Apply overhead & profit to', 'rates.opBase', r.opBase, { type: 'select', options: [['all', 'All direct costs'], ['noMaterials', 'Direct costs except materials (materials already marked up)']] })}
        ${UI.field('Calculate profit on', 'rates.profitBase', r.profitBase, { type: 'select', options: [['direct', 'Direct cost'], ['directPlusOverhead', 'Direct cost + overhead (compounded)']] })}
        ${UI.field('Sales tax rate', 'rates.taxPct', r.taxPct, { type: 'number', suffix: '%', min: 0 })}
        ${UI.field('Tax applies to', 'rates.taxBase', r.taxBase, { type: 'select', options: [['none', 'No tax'], ['materials', 'Materials only (incl. markup)'], ['subtotal', 'Whole subtotal']] })}
      </div><p class="muted small">These defaults are copied into each new T&amp;M ticket and change order. Existing documents keep their own pricing settings, so changing rates here never alters documents you already sent.</p></div>
      <div class="card"><div class="card-h"><h2>Equipment rates</h2></div>
        <div id="eq-list">${listRows('equipment', r.equipment)}</div><button type="button" class="btn sm ghost" data-addl="equipment">${UI.icon('plus')} Add equipment</button></div>`;
    if (tab === 'documents') body = `<div class="card"><div class="card-h"><h2>Change order proposal defaults</h2><span class="muted small">Used for new change orders; editable on each proposal.</span></div><div class="form-grid">
        ${UI.field('Introduction sentence', 'docs.coIntro', d.coIntro, { type: 'textarea', rows: 2, cls: 'span2' })}
        ${UI.field('Default payment terms', 'docs.paymentTerms', d.paymentTerms, { type: 'textarea', rows: 3, cls: 'span2' })}
        ${UI.field('Default exclusions (one per line)', 'docs.exclusions', d.exclusions, { type: 'textarea', rows: 5 })}
        ${UI.field('Default assumptions (one per line)', 'docs.assumptions', d.assumptions, { type: 'textarea', rows: 5 })}
        ${UI.field('Proposal valid for (days)', 'docs.validityDays', d.validityDays, { type: 'number', min: 1 })}
        ${UI.field('Footer text', 'docs.footer', d.footer)}
      </div></div>
      <div class="card"><div class="card-h"><h2>T&amp;M ticket &amp; branding</h2></div><div class="form-grid">
        ${UI.field('Customer acknowledgement text on T&M tickets', 'docs.tmAck', d.tmAck, { type: 'textarea', rows: 3, cls: 'span2' })}
        ${UI.field('PDF accent color', 'docs.accent', d.accent, { type: 'color' })}
        ${UI.field('Show license information on documents', 'docs.showLicense', d.showLicense, { type: 'checkbox' })}
      </div><p class="small"><a href="#/doc/blank-co">Preview blank change order form</a> · <a href="#/doc/blank-ticket">Preview blank T&amp;M field form</a></p></div>`;
    if (tab === 'numbering') body = `<div class="card"><div class="card-h"><h2>Document numbering</h2></div><div class="form-grid">
        ${UI.field('T&M ticket prefix', 'numbering.tmPrefix', n.tmPrefix)}
        ${UI.field('Next T&M ticket number', 'numbering.tmNext', n.tmNext, { type: 'number', min: 1, hint: 'Next ticket: <b id="nx-tm"></b>' })}
        ${UI.field('Change order prefix', 'numbering.coPrefix', n.coPrefix)}
        ${UI.field('Next change order number', 'numbering.coNext', n.coNext, { type: 'number', min: 1, hint: 'Next change order: <b id="nx-co"></b>' })}
      </div></div>
      <div class="card"><div class="card-h"><h2>Currency</h2></div><div class="form-grid">
        ${UI.field('Currency', 'currency.code', cur.code, { type: 'select', options: [['USD', 'US Dollar (USD)'], ['CAD', 'Canadian Dollar (CAD)'], ['EUR', 'Euro (EUR)'], ['GBP', 'British Pound (GBP)'], ['AUD', 'Australian Dollar (AUD)'], ['NZD', 'New Zealand Dollar (NZD)'], ['MXN', 'Mexican Peso (MXN)']] })}
        ${UI.field('Number format', 'currency.locale', cur.locale, { type: 'select', options: [['en-US', 'United States (1,234.56)'], ['en-CA', 'Canada – English'], ['fr-CA', 'Canada – French'], ['en-GB', 'United Kingdom'], ['en-AU', 'Australia'], ['es-MX', 'Mexico']] })}
      </div></div>`;

    return {
      title: 'Settings',
      html: `<div class="page-h"><div><h1>Settings</h1><p class="muted">Company details, rates and document defaults.</p></div></div>
        <div class="tabs">${TABS.map(([k, l]) => `<a href="#/settings/${k}" class="${k === tab ? 'active' : ''}">${e(l)}</a>`).join('')}</div>
        <form id="set-form">${body}
        <div class="savebar"><span class="muted small" id="set-msg">Changes are not saved until you click Save.</span><button type="button" class="btn primary" id="set-save">${UI.icon('check')} Save settings</button></div></form>`,
      mount(root) {
        const form = root.querySelector('#set-form');
        let dirty = false;
        form.addEventListener('input', () => { dirty = true; root.querySelector('#set-msg').textContent = 'You have unsaved changes.'; nx(); });
        const nx = () => {
          const a = root.querySelector('#nx-tm'), b = root.querySelector('#nx-co');
          if (a) a.textContent = form.querySelector('[name="numbering.tmPrefix"]').value + form.querySelector('[name="numbering.tmNext"]').value;
          if (b) b.textContent = form.querySelector('[name="numbering.coPrefix"]').value + form.querySelector('[name="numbering.coNext"]').value;
        };
        nx();
        const collect = () => {
          form.querySelectorAll('[name]').forEach((el) => {
            if (el.type === 'file') return;
            let v = el.type === 'checkbox' ? el.checked : el.value;
            if (el.type === 'number') v = U.num(v);
            UI.setPath(st, el.name, v);
          });
          form.querySelectorAll('[data-l]').forEach((el) => UI.setPath(st.rates, el.dataset.l, el.type === 'number' ? U.num(el.value) : el.value));
        };
        const redrawList = (kind) => {
          collect();
          const box = root.querySelector(kind === 'equipment' ? '#eq-list' : '#lab-list');
          box.innerHTML = listRows(kind, st.rates[kind]);
        };
        form.addEventListener('click', (ev) => {
          const a = ev.target.closest('[data-addl]'), rm = ev.target.closest('[data-rml]');
          if (a) { collect(); st.rates[a.dataset.addl].push({ name: '', rate: 0 }); redrawList(a.dataset.addl); dirty = true; const ins = root.querySelectorAll(`[data-l^="${a.dataset.addl}."]`); if (ins.length) ins[ins.length - 2].focus(); }
          if (rm) { collect(); const [k, i] = rm.dataset.rml.split('.'); st.rates[k].splice(+i, 1); redrawList(k); dirty = true; }
        });
        const logoIn = root.querySelector('#logo-in');
        if (logoIn) logoIn.onchange = async () => {
          const f = logoIn.files[0];
          if (!f) return;
          if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return UI.toast('Logo must be a PNG, JPG or WebP image.', 'err');
          if (f.size > 15 * 1024 * 1024) return UI.toast('Logo image is too large (max 15 MB).', 'err');
          try {
            S.settings.company.logo = await U.resizeImage(f, 640, 'image/png');
            await Store.saveSettings(); UI.toast('Logo saved'); SP.App.route();
          } catch (err) { UI.toast(err.message, 'err'); }
        };
        const logoRm = root.querySelector('#logo-rm');
        if (logoRm) logoRm.onclick = async () => { S.settings.company.logo = ''; await Store.saveSettings(); SP.App.route(); };
        const save = async () => {
          collect();
          const errs = [];
          if (tab === 'company' && !String(st.company.name).trim()) errs.push('Company name is required.');
          if (tab === 'company' && st.company.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.company.email)) errs.push('Company email looks incorrect.');
          if (tab === 'rates') {
            st.rates.labourClasses = st.rates.labourClasses.filter((x) => String(x.name).trim());
            st.rates.equipment = st.rates.equipment.filter((x) => String(x.name).trim());
            if ([st.rates.otMult, st.rates.dtMult, st.rates.overheadPct, st.rates.profitPct, st.rates.taxPct, st.rates.materialMarkupPct, ...st.rates.labourClasses.map((x) => x.rate), ...st.rates.equipment.map((x) => x.rate)].some((v) => U.num(v) < 0)) errs.push('Rates and percentages cannot be negative.');
            if (st.rates.taxPct > 25) errs.push('Tax rate above 25% looks wrong. Enter a percentage like 7.5.');
          }
          if (tab === 'numbering' && (!(st.numbering.tmNext >= 1) || !(st.numbering.coNext >= 1))) errs.push('Next numbers must be 1 or more.');
          if (errs.length) return UI.alert('Please check', '<ul>' + errs.map((x) => `<li>${e(x)}</li>`).join('') + '</ul>');
          const logo = S.settings.company.logo;
          Object.assign(S.settings, st);
          S.settings.company.logo = logo;
          if (tab === 'company') S.settings.sampleCompany = false;
          await Store.saveSettings();
          dirty = false;
          UI.toast('Settings saved');
          SP.App.route();
        };
        root.querySelector('#set-save').onclick = save;
        SP.App.onLeave(() => { if (dirty) UI.toast('Settings changes were not saved.', 'err'); });
      },
    };
  };

  /* ---------- Backup & data ---------- */
  V.data = () => {
    const counts = { customers: S.customers.length, projects: S.projects.length, tickets: S.tickets.length, cos: S.cos.length };
    const sample = Store.hasSample();
    return {
      title: 'Backup & Data',
      html: `<div class="page-h"><div><h1>Backup &amp; data</h1><p class="muted">Your data lives only in this browser on this device. Nothing is sent to SITEPILOT or anyone else.</p></div></div>
      <section class="grid-2">
        <div class="card"><div class="card-h"><h2>${UI.icon('download')} Backup</h2></div>
          <p>Download one file containing all customers, projects, tickets, change orders, photos, signatures and settings.</p>
          <p class="muted small">Last backup: <b>${S.settings.lastBackup ? e(U.dateTime(S.settings.lastBackup)) : 'never'}</b>. We recommend a weekly backup saved to a cloud drive or USB stick.</p>
          <button class="btn primary" id="d-backup">${UI.icon('download')} Download backup file</button></div>
        <div class="card"><div class="card-h"><h2>${UI.icon('upload')} Restore</h2></div>
          <p>Restore a backup file made with SITEPILOT ChangeOrder. Use this to move to a new computer or browser, or to recover data.</p>
          <p class="muted small">Restoring <b>replaces</b> all data currently in this browser.</p>
          <label class="btn">${UI.icon('upload')} Choose backup file…<input type="file" id="d-restore" accept=".json,application/json" hidden></label></div>
      </section>
      <section class="grid-2">
        <div class="card"><div class="card-h"><h2>${UI.icon('dashboard')} Sample data</h2></div>
          ${sample ? `<p>Sample records are loaded (marked <span class="tag-sample">SAMPLE</span>). Removing them keeps everything you created yourself.</p><button class="btn primary" id="d-rmsample">${UI.icon('trash')} Remove sample data</button>`
          : `<p>No sample data is loaded. You can load the demo company to explore the features. Your own records are kept.</p><button class="btn" id="d-loadsample">Load sample data</button>`}
        </div>
        <div class="card"><div class="card-h"><h2>${UI.icon('data')} Storage</h2></div>
          <dl class="dl"><dt>Storage engine</dt><dd>${e(SP.DB.mode)}${SP.DB.mode === 'IndexedDB' ? ' (recommended)' : ''}</dd>
          <dt>Protected from automatic cleanup</dt><dd>${SP.DB.persisted ? 'Yes' : 'Not guaranteed by this browser – keep regular backups'}</dd>
          <dt>Records</dt><dd>${counts.customers} customers · ${counts.projects} projects · ${counts.tickets} T&amp;M tickets · ${counts.cos} change orders</dd>
          <dt>Space used</dt><dd id="d-space">Checking…</dd></dl></div>
      </section>
      <div class="card"><div class="card-h"><h2>${UI.icon('report')} Export everything to Excel</h2></div><p>One workbook with the change order register, T&amp;M register, project, customer, labor, material, equipment, outstanding and monthly reports.</p><button class="btn" id="d-xlsx">${UI.icon('download')} Download Excel workbook</button></div>
      <div class="card danger-zone"><div class="card-h"><h2>${UI.icon('alert')} Erase all data</h2></div><p>Permanently delete everything stored by SITEPILOT ChangeOrder in this browser and return to the welcome screen. Download a backup first.</p><button class="btn danger" id="d-erase">Erase all data…</button></div>`,
      async mount(root) {
        root.querySelector('#d-backup').onclick = () => V.backupNow().then(() => SP.App.route());
        root.querySelector('#d-restore').onchange = (ev) => { V.restoreFromFile(ev.target.files[0]); ev.target.value = ''; };
        root.querySelector('#d-xlsx').onclick = () => SP.Reports.workbook();
        const rs = root.querySelector('#d-rmsample');
        if (rs) rs.onclick = async () => {
          if (!(await UI.confirm('Remove sample data?', 'All records marked SAMPLE (and the sample company profile) will be deleted. Records you created yourself are kept.', 'Remove sample data', true))) return;
          await Store.removeSample(); UI.toast('Sample data removed. Your workspace is ready.');
          SP.App.go(S.settings.company.name ? '#/dashboard' : '#/settings');
        };
        const ls = root.querySelector('#d-loadsample');
        if (ls) ls.onclick = async () => { await SP.Sample.load(); UI.toast('Sample data loaded'); SP.App.go('#/dashboard'); };
        root.querySelector('#d-erase').onclick = async () => {
          const v = await UI.modal({
            title: 'Erase all data?', body: '<p>This permanently deletes all customers, projects, tickets, change orders, photos and settings in this browser.</p><p>Type <b>ERASE</b> to confirm.</p>' + UI.field('Confirmation', 'confirm', '', {}),
            actions: [{ label: 'Cancel', value: null }, { label: 'Erase everything', kind: 'danger', handler: (ctx) => { if (ctx.el.querySelector('[name=confirm]').value.trim() !== 'ERASE') throw new Error('Type ERASE in capitals to confirm.'); return true; } }],
          });
          if (!v) return;
          await Store.eraseAll(); UI.toast('All data erased'); SP.App.go('#/dashboard'); SP.App.route();
        };
        const est = await SP.DB.estimate();
        const sp = root.querySelector('#d-space');
        if (sp) sp.textContent = est && est.usage != null ? `${(est.usage / 1048576).toFixed(1)} MB used${est.quota ? ' of about ' + Math.round(est.quota / 1048576).toLocaleString() + ' MB available' : ''}` : 'Not reported by this browser';
      },
    };
  };
})(window.SP);
