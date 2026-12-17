/* SITEPILOT ChangeOrder - phone / installable web app support (hosted copy only).
 * Registers the offline service worker, shows "install on your phone" help,
 * offers updates, and uses the share sheet for files on iPhone/iPad. */
'use strict';
(function (SP) {
  if (!/^https?:$/.test(location.protocol)) return; // the ZIP (file://) version never runs this
  const U = SP.U, UI = SP.UI, App = SP.App, V = SP.V;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const isPhone = isIOS || isAndroid;
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const DISMISS = 'sp-install-dismissed';
  let deferredPrompt = null;
  SP.PWA = { isIOS, isAndroid, standalone, updateReady: false };

  /* ---------- offline service worker + updates ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { scope: './' }).then((reg) => {
        SP.PWA.reg = reg;
        const watch = (w) => {
          if (!w) return;
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) { SP.PWA.updateReady = true; SP.PWA.waiting = w; App.banner && App.banner(); }
          });
        };
        if (reg.waiting && navigator.serviceWorker.controller) { SP.PWA.updateReady = true; SP.PWA.waiting = reg.waiting; App.banner && App.banner(); }
        watch(reg.installing);
        reg.addEventListener('updatefound', () => watch(reg.installing));
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch((err) => console.warn('Offline mode unavailable', err));
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (SP.PWA.applying && !reloading) { reloading = true; location.reload(); } });
    });
  }
  SP.PWA.applyUpdate = () => {
    const w = SP.PWA.waiting;
    if (!w) return location.reload();
    SP.PWA.applying = true;
    w.postMessage('skipWaiting');
    setTimeout(() => location.reload(), 3000);
  };

  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); deferredPrompt = ev; refresh(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; try { localStorage.setItem(DISMISS, '1'); } catch (e) { /* ignore */ } refresh(); UI.toast('SITEPILOT is installed. Open it from your home screen.'); });

  const showInstall = () => !standalone() && (isPhone || deferredPrompt) && !(localStorage.getItem(DISMISS));
  const SHARE_IC = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  function installHtml(big) {
    let how;
    if (deferredPrompt) how = `<button class="btn primary sm" data-pwa-install>${UI.icon('plus')} Install app</button>`;
    else if (isIOS) how = `<span class="pwa-how">In <b>Safari</b>, tap ${SHARE_IC} <b>Share</b>, then <b>Add to Home Screen</b>.</span>`;
    else if (isAndroid) how = `<span class="pwa-how">In <b>Chrome</b>, tap the <b>⋮ menu</b>, then <b>Add to Home screen</b> (or <b>Install app</b>).</span>`;
    else how = '';
    const why = isIOS
      ? 'It then opens like an app and works with no signal. <b>Do this before you enter your data:</b> on iPhone the home-screen app keeps its own data, separate from Safari.'
      : 'It then opens like an app and works with no signal on the job site.';
    return `<div class="pwa-install${big ? ' big' : ''}" role="note">${UI.icon('info')}<div><b>${isPhone ? 'Put SITEPILOT on your home screen' : 'Install SITEPILOT as an app'}</b><p>${why}</p>${how}</div><button class="icon-btn" data-pwa-dismiss aria-label="Hide this tip">${UI.icon('x')}</button></div>`;
  }
  function wire(root) {
    const i = root.querySelector('[data-pwa-install]');
    if (i) i.onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (e) { /* ignore */ } deferredPrompt = null; refresh(); };
    const d = root.querySelector('[data-pwa-dismiss]');
    if (d) d.onclick = () => { try { localStorage.setItem(DISMISS, '1'); } catch (e) { /* ignore */ } refresh(); };
    const u = root.querySelector('[data-pwa-update]');
    if (u) u.onclick = () => SP.PWA.applyUpdate();
  }
  function refresh() {
    document.querySelectorAll('.pwa-install').forEach((x) => x.remove());
    if (document.querySelector('.welcome')) decorateWelcome(); else if (App.banner) App.banner();
  }

  /* banner area: install tip + update notice */
  const origBanner = App.banner;
  App.banner = function () {
    origBanner.apply(this, arguments);
    const el = document.getElementById('banner');
    if (!el || document.querySelector('.welcome')) return;
    let h = '';
    if (SP.PWA.updateReady) h += `<div class="banner sample">${UI.icon('info')}<span><b>A new version of SITEPILOT is ready.</b> Your data is kept.</span><button class="btn sm primary" data-pwa-update>Update now</button></div>`;
    if (showInstall()) h += installHtml(false);
    if (h) { el.insertAdjacentHTML('afterbegin', h); wire(el); }
  };

  /* first screen: show the tip inside the welcome card */
  function decorateWelcome() {
    const card = document.querySelector('.welcome-card');
    if (!card || card.querySelector('.pwa-install') || !showInstall()) return;
    const brand = card.querySelector('.welcome-brand');
    brand.insertAdjacentHTML('afterend', installHtml(true));
    wire(card);
  }
  const origWelcome = V.welcome;
  V.welcome = function (main) { origWelcome.call(this, main); decorateWelcome(); };

  /* ---------- files on iPhone/iPad: use the share sheet (Save to Files, Mail, AirDrop) ---------- */
  if (isIOS && navigator.canShare) {
    const origDownload = U.download;
    U.download = (filename, data, mime) => {
      const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
      let file;
      try { file = new File([blob], filename, { type: blob.type || mime || 'application/octet-stream' }); } catch (e) { return origDownload(filename, blob, mime); }
      if (!navigator.canShare({ files: [file] })) return origDownload(filename, blob, mime);
      navigator.share({ files: [file], title: filename }).catch((err) => {
        if (err && err.name === 'AbortError') return; // the user closed the share sheet
        origDownload(filename, blob, mime);
      });
    };
  }

  /* ---------- printing from the home-screen app on iPhone ---------- */
  if (isIOS) {
    const origPrint = window.print.bind(window);
    window.print = () => {
      let opened = false;
      const mark = () => { opened = true; };
      window.addEventListener('beforeprint', mark, { once: true });
      origPrint();
      setTimeout(() => {
        window.removeEventListener('beforeprint', mark);
        if (!opened && standalone()) UI.alert('Print or save as PDF', 'If the print screen did not open on this iPhone, download a backup (Backup &amp; Data), restore it in SITEPILOT on a computer and print from there. You can also take a screenshot of the document.');
      }, 1500);
    };
  }
})(window.SP);
