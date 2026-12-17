/* SITEPILOT ChangeOrder - local storage layer (IndexedDB with localStorage fallback) */
'use strict';
(function (SP) {
  const DB_NAME = 'sitepilot-changeorder';
  const DB_VERSION = 1;
  const STORES = ['meta', 'customers', 'projects', 'tickets', 'cos', 'activity', 'files'];
  const LS_PREFIX = 'sitepilot-co:';

  const idbReq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  const IDB = {
    db: null,
    open() {
      return new Promise((res, rej) => {
        if (!('indexedDB' in window) || !window.indexedDB) return rej(new Error('IndexedDB not available'));
        let req;
        try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { return rej(e); }
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
        };
        req.onsuccess = () => { this.db = req.result; res(); };
        req.onerror = () => rej(req.error || new Error('IndexedDB open failed'));
        req.onblocked = () => rej(new Error('Database is open in another tab with an older version. Close other tabs and reload.'));
      });
    },
    tx(store, mode) { return this.db.transaction(store, mode).objectStore(store); },
    getAll(store) { return idbReq(this.tx(store, 'readonly').getAll()); },
    get(store, id) { return idbReq(this.tx(store, 'readonly').get(id)); },
    put(store, obj) {
      return new Promise((res, rej) => {
        const t = this.db.transaction(store, 'readwrite');
        t.objectStore(store).put(obj);
        t.oncomplete = () => res();
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('Save aborted (storage may be full)'));
      });
    },
    del(store, id) {
      return new Promise((res, rej) => {
        const t = this.db.transaction(store, 'readwrite');
        t.objectStore(store).delete(id);
        t.oncomplete = () => res(); t.onerror = () => rej(t.error);
      });
    },
    replaceAll(data) {
      return new Promise((res, rej) => {
        const t = this.db.transaction(STORES, 'readwrite');
        for (const s of STORES) {
          const os = t.objectStore(s);
          os.clear();
          for (const o of data[s] || []) os.put(o);
        }
        t.oncomplete = () => res();
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('Restore aborted (storage may be full)'));
      });
    },
  };

  const LS = {
    load(store) { try { return JSON.parse(localStorage.getItem(LS_PREFIX + store) || '{}'); } catch (e) { return {}; } },
    save(store, map) { localStorage.setItem(LS_PREFIX + store, JSON.stringify(map)); },
    async open() { localStorage.setItem(LS_PREFIX + 'probe', '1'); localStorage.removeItem(LS_PREFIX + 'probe'); },
    async getAll(store) { return Object.values(this.load(store)); },
    async get(store, id) { return this.load(store)[id]; },
    async put(store, obj) { const m = this.load(store); m[obj.id] = obj; this.save(store, m); },
    async del(store, id) { const m = this.load(store); delete m[id]; this.save(store, m); },
    async replaceAll(data) {
      for (const s of STORES) { const m = {}; for (const o of data[s] || []) m[o.id] = o; this.save(s, m); }
    },
  };

  const DB = (SP.DB = {
    STORES,
    mode: 'none',
    backend: null,
    async init() {
      try { await IDB.open(); this.backend = IDB; this.mode = 'IndexedDB'; }
      catch (e) {
        console.warn('IndexedDB unavailable, using localStorage', e);
        try { await LS.open(); this.backend = LS; this.mode = 'localStorage'; }
        catch (e2) { this.backend = null; this.mode = 'none'; throw new Error('Your browser is blocking local storage for this page. See the Troubleshooting guide.'); }
      }
      try { if (navigator.storage && navigator.storage.persist) this.persisted = await navigator.storage.persist(); } catch (e) { this.persisted = false; }
    },
    getAll(store) { return this.backend.getAll(store); },
    get(store, id) { return this.backend.get(store, id); },
    async put(store, obj) {
      try { await this.backend.put(store, obj); }
      catch (e) { SP.onStorageError && SP.onStorageError(e); throw e; }
    },
    del(store, id) { return this.backend.del(store, id); },
    replaceAll(data) { return this.backend.replaceAll(data); },
    async estimate() {
      try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) { /* ignore */ }
      return null;
    },
  });
})(window.SP);
