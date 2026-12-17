/* SITEPILOT ChangeOrder - app shell, router and boot */
'use strict';
(function (SP) {
  const U = SP.U, UI = SP.UI, S = SP.S, Store = SP.Store, e = U.esc;
  const V = (SP.V = SP.V || {});

  const NAV = [
    ['dashboard', 'Dashboard', 'dashboard'],
    ['tickets', 'T&M Tickets', 'ticket'],
    ['cos', 'Change Orders', 'co'],
    ['projects', 'Projects', 'project'],
    ['customers', 'Customers', 'customer'],
    ['reports', 'Reports', 'report'],
    ['settings', 'Settings', 'settings'],
    ['data', 'Backup & Data', 'data'],
  ];

  const App = (SP.App = {
    leaveHooks: [],
    onLeave(fn) { App.leaveHooks.push(fn); },
    go(hash) { if (location.hash === hash) App.route(); else location.hash = hash; },

    shell() {
      document.getElementById('app').innerHTML = `
      <aside id="side" aria-label="Main navigation">
        <a class="brand" href="#/dashboard">${UI.logo(true)}<span><b>SITEPILOT</b><small>ChangeOrder</small></span></a>
        <a class="side-cta" href="#/tickets/new">${UI.icon('plus')} New T&amp;M Ticket</a>
        <nav>${NAV.map(([k, l, i]) => `<a href="#/${k}" data-nav="${k}">${UI.icon(i)}<span>${e(l)}</span></a>`).join('')}</nav>
        <div class="side-foot"><div id="save-state">${UI.icon('check')} All changes saved locally</div><small>v${Store.APP_VERSION} · Data stays on this device</small></div>
      </aside>
      <div id="wrap">
        <header id="top">
          <button class="icon-btn only-m" id="menu-btn" aria-label="Menu">${UI.icon('menu')}</button>
          <a class="brand-m only-m" href="#/dashboard">${UI.logo()}<b>SITEPILOT</b></a>
          <form id="gsearch" role="search">${UI.icon('search')}<input type="search" id="gsearch-q" placeholder="Search tickets, change orders, projects, customers…" aria-label="Search"></form>
          <div class="top-actions">
            <a class="btn ghost hide-s" href="#/cos/new">${UI.icon('co')} New change order</a>
            <a class="btn primary hide-s" href="#/tickets/new">${UI.icon('plus')} New T&amp;M ticket</a>
          </div>
        </header>
        <div id="banner"></div>
        <main id="main" tabindex="-1"></main>
      </div>
      <nav id="tabbar" aria-label="Quick navigation">
        <a href="#/dashboard" data-nav="dashboard">${UI.icon('dashboard')}<span>Home</span></a>
        <a href="#/tickets" data-nav="tickets">${UI.icon('ticket')}<span>Tickets</span></a>
        <a href="#/tickets/new" class="tab-new" aria-label="New T&M ticket">${UI.icon('plus')}</a>
        <a href="#/cos" data-nav="cos">${UI.icon('co')}<span>COs</span></a>
        <a href="#" id="tab-more">${UI.icon('more')}<span>More</span></a>
      </nav>
      <div id="scrim"></div>`;
      const side = document.getElementById('side');
      const toggle = (on) => document.body.classList.toggle('nav-open', on);
      document.getElementById('menu-btn').onclick = () => toggle(!document.body.classList.contains('nav-open'));
      document.getElementById('tab-more').onclick = (ev) => { ev.preventDefault(); toggle(true); };
      document.getElementById('scrim').onclick = () => toggle(false);
      side.addEventListener('click', (ev) => { if (ev.target.closest('a')) toggle(false); });
      document.getElementById('gsearch').onsubmit = (ev) => {
        ev.preventDefault();
        const q = document.getElementById('gsearch-q').value.trim();
        App.go('#/search/' + encodeURIComponent(q));
      };
    },

    banner() {
      const el = document.getElementById('banner');
      if (!el) return;
      let h = '';
      if (Store.hasSample()) {
        h += `<div class="banner sample">${UI.icon('info')}<span><b>You are viewing sample data.</b> Records marked <span class="tag-sample">SAMPLE</span> are examples. Explore freely, then remove them to start with your own work.</span><a class="btn sm" href="#/data">Remove sample data</a></div>`;
      }
      const last = S.settings.lastBackup;
      if (Store.hasRealData() && !sessionStorage.getItem('sp-snooze-backup') && (!last || (Date.now() - new Date(last).getTime()) > 7 * 86400000)) {
        h += `<div class="banner warn">${UI.icon('alert')}<span><b>${last ? 'Your last backup was ' + e(U.dateTime(last)) + '.' : 'You have not made a backup yet.'}</b> Your data is stored only in this browser. Download a backup regularly.</span><button class="btn sm" data-backup-now>Back up now</button><button class="icon-btn" data-snooze aria-label="Remind me later">${UI.icon('x')}</button></div>`;
      }
      if (SP.DB.mode === 'localStorage') {
        h += `<div class="banner warn">${UI.icon('alert')}<span><b>Limited storage mode.</b> This browser blocked the main database for this page, so data is kept in a small fallback store (about 5 MB, photos may not fit). See Troubleshooting for how to fix this.</span></div>`;
      }
      el.innerHTML = h;
      const b = el.querySelector('[data-backup-now]');
      if (b) b.onclick = () => V.backupNow();
    },

    setSaveState(state) {
      const el = document.getElementById('save-state');
      if (!el) return;
      if (state === 'saving') el.innerHTML = '<span class="dot-pulse"></span> Saving…';
      else if (state === 'error') el.innerHTML = UI.icon('alert') + ' Save failed – see message';
      else el.innerHTML = UI.icon('check') + ' All changes saved locally';
      el.className = state || '';
    },

    async route() {
      document.querySelectorAll('.modal-ov').forEach((x) => x.remove());
      document.body.classList.remove('modal-open', 'nav-open');
      for (const fn of App.leaveHooks.splice(0)) { try { await fn(); } catch (err) { console.error(err); } }
      const hash = location.hash || '#/dashboard';
      const [path, qs] = hash.split('?');
      App.query = new URLSearchParams(qs || '');
      const parts = path.replace(/^#\/?/, '').split('/').map((x) => { try { return decodeURIComponent(x); } catch (err) { return x; } });
      const main = document.getElementById('main');
      if (!S.workspace || !S.workspace.initialized) { V.welcome(main); App.highlight(''); return; }
      const [a, b, c] = parts;
      App.highlight(a);
      if (a !== 'search') { const gi = document.getElementById('gsearch-q'); if (gi) gi.value = ''; }
      document.body.classList.toggle('doc-mode', a === 'doc');
      let r;
      try {
        switch (a) {
          case '': case 'dashboard': r = V.dashboard(); break;
          case 'tickets': r = !b ? V.tickets() : b === 'new' ? V.ticketNew(c) : V.ticketEdit(b); break;
          case 'cos': r = !b ? V.cos() : b === 'new' ? V.coNew(c) : c === 'edit' ? V.coEdit(b) : V.coView(b); break;
          case 'projects': r = b ? V.projectView(b) : V.projects(); break;
          case 'customers': r = b ? V.customerView(b) : V.customers(); break;
          case 'reports': r = b ? V.report(b) : V.reports(); break;
          case 'settings': r = V.settings(b); break;
          case 'data': r = V.data(); break;
          case 'search': r = V.search(b || ''); break;
          case 'doc': r = await V.doc(b, c); break;
          default: r = { html: UI.empty('alert', 'Page not found', 'This page does not exist.', '<a class="btn primary" href="#/dashboard">Go to dashboard</a>') };
        }
        r = await r;
      } catch (err) {
        console.error(err);
        r = { html: UI.empty('alert', 'Something went wrong', e(err.message || String(err)), '<a class="btn" href="#/dashboard">Back to dashboard</a>') };
      }
      main.innerHTML = r.html;
      if (r.title) document.title = r.title + ' · SITEPILOT ChangeOrder';
      else document.title = 'SITEPILOT ChangeOrder';
      App.banner();
      if (r.mount) { try { await r.mount(main); } catch (err) { console.error(err); UI.toast(err.message, 'err'); } }
      if (!r.keepScroll) window.scrollTo(0, 0);
    },
    highlight(a) {
      document.querySelectorAll('[data-nav]').forEach((n) => n.classList.toggle('active', n.dataset.nav === a || (a === '' && n.dataset.nav === 'dashboard')));
    },
  });

  /* ---------- first-run welcome ---------- */
  V.welcome = (main) => {
    document.getElementById('banner').innerHTML = '';
    main.innerHTML = `<div class="welcome">
      <div class="welcome-card">
        <div class="welcome-brand">${UI.logo()}<div><b>SITEPILOT</b><span>ChangeOrder</span></div></div>
        <h1>Stop losing money on extra work.</h1>
        <p class="lead">Record T&amp;M tickets in the field, turn them into professional change order proposals, and track every dollar from approval to payment.</p>
        <div class="welcome-opts">
          <button class="opt" id="w-sample">${UI.icon('dashboard', 'big')}<b>Explore with sample data</b><span>A complete demo company with 3 projects, 10 T&amp;M tickets and 8 change orders. You can remove it any time.</span></button>
          <button class="opt" id="w-blank">${UI.icon('plus', 'big')}<b>Start a blank workspace</b><span>Begin with your own company details, customers and projects.</span></button>
        </div>
        <button class="linkbtn" id="w-restore">${UI.icon('upload')} Restore from a backup file</button>
        <input type="file" id="w-file" accept=".json,application/json" hidden>
        <p class="fine">${UI.icon('info')} Your data is stored privately in this browser on this device. Nothing is uploaded. Use <b>Backup &amp; Data</b> to make backup files.</p>
      </div></div>`;
    main.querySelector('#w-sample').onclick = async () => { await SP.Sample.load(); App.go('#/dashboard'); UI.toast('Sample workspace loaded'); };
    main.querySelector('#w-blank').onclick = async () => { await Store.setWorkspace({ initialized: true }); App.go('#/settings'); UI.toast('Blank workspace ready. Start with your company details.'); };
    main.querySelector('#w-restore').onclick = () => main.querySelector('#w-file').click();
    main.querySelector('#w-file').onchange = (ev) => V.restoreFromFile(ev.target.files[0]);
  };

  /* ---------- backup helpers used in several places ---------- */
  V.backupNow = async () => {
    const data = await Store.exportData();
    const stamp = U.today() + '_' + new Date().toTimeString().slice(0, 5).replace(':', '');
    U.download(`SITEPILOT-ChangeOrder-backup_${stamp}.json`, JSON.stringify(data), 'application/json');
    S.settings.lastBackup = U.nowISO();
    await Store.saveSettings();
    App.banner();
    UI.toast('Backup downloaded. Keep the file somewhere safe (e.g. cloud drive).');
  };
  V.restoreFromFile = async (file) => {
    if (!file) return;
    if (file.size > 300 * 1024 * 1024) return UI.alert('File too large', 'This file is larger than 300 MB and is not a valid backup.');
    let obj;
    try { obj = JSON.parse(await U.readFile(file, 'text')); } catch (err) { return UI.alert('Cannot read backup', 'This file is not a valid SITEPILOT backup (it is not JSON).'); }
    try { Store.validateBackup(obj); } catch (err) { return UI.alert('Cannot restore', e(err.message)); }
    const d = obj.data;
    const ok = await UI.confirm('Restore this backup?', `Backup from <b>${e(U.dateTime(obj.exported) || 'unknown date')}</b> containing ${(d.customers || []).length} customers, ${(d.projects || []).length} projects, ${(d.tickets || []).length} T&amp;M tickets and ${(d.cos || []).length} change orders.<br><br><b>This replaces everything currently in this browser.</b> Make a backup of the current data first if you need it.`, 'Replace and restore', true);
    if (!ok) return;
    try {
      await Store.restore(obj);
      if (!S.workspace) await Store.setWorkspace({ initialized: true });
      UI.toast('Backup restored');
      App.go('#/dashboard');
      App.route();
    } catch (err) { UI.alert('Restore failed', e(err.message)); }
  };

  /* ---------- boot ---------- */
  SP.onStorageError = (err) => {
    App.setSaveState('error');
    const quota = /quota|full|space/i.test(String(err && (err.name + err.message)));
    UI.toast(quota ? 'Storage is full. Remove large photos or back up and clear old records.' : 'Could not save: ' + (err && err.message), 'err');
  };
  document.addEventListener('submit', (ev) => ev.preventDefault());
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-goto-totals]')) { const t = document.getElementById('totals'); if (t) t.scrollIntoView({ behavior: 'smooth' }); }
    if (ev.target.closest('[data-snooze]')) { sessionStorage.setItem('sp-snooze-backup', '1'); App.banner(); }
  });
  window.addEventListener('error', (ev) => { console.error(ev.error || ev.message); });
  window.addEventListener('unhandledrejection', (ev) => { console.error(ev.reason); UI.toast((ev.reason && ev.reason.message) || 'Unexpected error', 'err'); });

  async function boot() {
    const app = document.getElementById('app');
    try {
      await SP.DB.init();
      await Store.load();
    } catch (err) {
      app.innerHTML = `<div class="fatal">${UI.logo()}<h1>SITEPILOT ChangeOrder could not start</h1><p>${e(err.message)}</p><p>Open the <b>Troubleshooting</b> guide in the Docs folder. The most common fix is to open the app in Google Chrome, Microsoft Edge or Firefox, and not in a private/incognito window.</p></div>`;
      return;
    }
    App.shell();
    window.addEventListener('hashchange', App.route);
    window.addEventListener('beforeunload', () => { for (const fn of App.leaveHooks) { try { fn(); } catch (err) { /* ignore */ } } });
    App.route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.SP);
