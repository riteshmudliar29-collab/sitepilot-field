/* SITEPILOT ChangeOrder - utilities (escaping, money, dates, CSV, XLSX, ZIP, downloads) */
'use strict';
window.SP = window.SP || {};
(function (SP) {
  const U = (SP.U = {});

  /* ---------- text ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  U.nl2br = (s) => U.esc(s).replace(/\r?\n/g, '<br>');
  U.uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.clone = (o) => JSON.parse(JSON.stringify(o));
  U.debounce = (fn, ms) => {
    let t;
    const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
    d.flush = (...a) => { clearTimeout(t); fn(...a); };
    return d;
  };
  U.slug = (s) => String(s || '').replace(/[^a-z0-9\-_.]+/gi, '_').replace(/_+/g, '_').slice(0, 80);

  /* ---------- numbers & money (all money is integer cents internally) ---------- */
  U.num = (v) => {
    if (v === '' || v == null) return 0;
    const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[$,\s%]/g, ''));
    return isFinite(n) ? n : 0;
  };
  // round a floating cents value to an integer cent (half away from zero, tolerant of binary float noise)
  U.rcc = (cents) => {
    if (!isFinite(cents)) return 0;
    const s = cents < 0 ? -1 : 1;
    return s * Math.round(Math.abs(cents) + 1e-6);
  };
  U.toCents = (dollars) => U.rcc(U.num(dollars) * 100);
  U.fromCents = (c) => Math.round(c) / 100;
  U.pctOf = (cents, pct) => U.rcc((cents * U.num(pct)) / 100);

  let moneyFmt = null, moneyKey = '';
  U.setCurrency = (code, locale) => {
    const k = (code || 'USD') + '|' + (locale || 'en-US');
    if (k === moneyKey) return;
    moneyKey = k;
    try {
      moneyFmt = new Intl.NumberFormat(locale || 'en-US', { style: 'currency', currency: code || 'USD' });
    } catch (e) {
      moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    }
  };
  U.setCurrency('USD', 'en-US');
  U.money = (cents) => moneyFmt.format((Math.round(cents || 0)) / 100);
  U.currencySymbol = () => {
    try {
      const p = moneyFmt.formatToParts(1).find((x) => x.type === 'currency');
      return p ? p.value : '$';
    } catch (e) { return '$'; }
  };
  U.fmtNum = (n, d) => {
    const v = U.num(n);
    return v.toLocaleString('en-US', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 2 : d });
  };
  U.fmtPrice = (n) => U.currencySymbol() + U.num(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  U.fmtPct = (n) => U.fmtNum(n, undefined) + '%';

  /* ---------- dates (stored as YYYY-MM-DD) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  U.iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  U.today = () => U.iso(new Date());
  U.nowISO = () => new Date().toISOString();
  U.parseDate = (s) => {
    if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return null;
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  U.validDate = (s) => {
    const d = U.parseDate(s);
    return !!d && U.iso(d) === String(s).slice(0, 10);
  };
  U.date = (s) => {
    const d = U.parseDate(s);
    return d ? pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + '/' + d.getFullYear() : '';
  };
  U.dateLong = (s) => {
    const d = U.parseDate(s);
    return d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  };
  U.dateTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  U.addDays = (s, n) => { const d = U.parseDate(s) || new Date(); d.setDate(d.getDate() + n); return U.iso(d); };
  U.daysBetween = (a, b) => {
    const x = U.parseDate(a), y = U.parseDate(b);
    if (!x || !y) return 0;
    return Math.round((y - x) / 86400000);
  };
  U.monthKey = (s) => (s ? String(s).slice(0, 7) : '');
  U.monthLabel = (key, short) => {
    if (!key) return '';
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', short ? { month: 'short' } : { month: 'long', year: 'numeric' });
  };

  /* ---------- download ---------- */
  U.download = (filename, data, mime) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  };
  U.dataURLtoBlob = (dataURL) => {
    const [head, b64] = String(dataURL).split(',');
    const mime = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
    const bin = atob(b64 || '');
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  };
  U.readFile = (file, as) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error || new Error('Could not read file'));
    if (as === 'text') r.readAsText(file); else r.readAsDataURL(file);
  });
  // downscale an image file to a JPEG/PNG data URL
  U.resizeImage = (file, maxDim, mime, quality) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let { width: w, height: h } = img;
      const s = Math.min(1, maxDim / Math.max(w, h));
      w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (mime === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      res(c.toDataURL(mime || 'image/jpeg', quality || 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('This image could not be read. Try a JPG or PNG.')); };
    img.src = url;
  });

  /* ---------- CSV ---------- */
  U.csv = (headers, rows) => {
    const q = (v) => {
      if (v == null) return '';
      let s = String(v);
      if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return '﻿' + [headers, ...rows].map((r) => r.map(q).join(',')).join('\r\n');
  };

  /* ---------- ZIP (store, no compression) ---------- */
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (u8) => {
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  U.zip = (files) => {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const name = enc.encode(f.name);
      const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dosTime, true);
      ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true);
      ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((s, p) => s + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  };

  /* ---------- XLSX writer ---------- */
  const xmlEsc = (s) => String(s == null ? '' : s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const excelSerial = (iso) => { const d = U.parseDate(iso); return d ? Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000) : null; };
  /**
   * sheets: [{ name, title?, columns:[{header, type:'text'|'money'|'number'|'date'|'pct'|'int', width}], rows:[[...values]], totals?:[...] }]
   * money values are integer cents.
   */
  U.xlsx = (sheets) => {
    const sym = xmlEsc(U.currencySymbol()).replace(/&quot;/g, '');
    // styles: 0 normal, 1 header, 2 money, 3 date, 4 number, 5 money bold, 6 title, 7 bold text, 8 pct, 9 int, 10 subtitle
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="4"><numFmt numFmtId="164" formatCode="&quot;${sym}&quot;#,##0.00;[Red]-&quot;${sym}&quot;#,##0.00"/><numFmt numFmtId="165" formatCode="mm/dd/yyyy"/><numFmt numFmtId="166" formatCode="0.00&quot;%&quot;"/><numFmt numFmtId="167" formatCode="&quot;${sym}&quot;#,##0.00##"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0B1F3A"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B1F3A"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF0B1F3A"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="12">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="164" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
    const used = new Set();
    const safeName = (n, i) => {
      let s = String(n || 'Sheet' + (i + 1)).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Sheet' + (i + 1);
      while (used.has(s.toLowerCase())) s = s.slice(0, 28) + ' ' + (i + 1);
      used.add(s.toLowerCase());
      return s;
    };
    const cell = (ref, v, type, bold) => {
      if (v == null || v === '') return '';
      if (type === 'money') return `<c r="${ref}" s="${bold ? 5 : 2}"><v>${U.num(v) / 100}</v></c>`;
      if (type === 'number') return `<c r="${ref}" s="4"><v>${U.num(v)}</v></c>`;
      if (type === 'int') return `<c r="${ref}" s="9"><v>${U.num(v)}</v></c>`;
      if (type === 'price') return `<c r="${ref}" s="11"><v>${U.num(v)}</v></c>`;
      if (type === 'pct') return `<c r="${ref}" s="8"><v>${U.num(v)}</v></c>`;
      if (type === 'date') { const sv = excelSerial(v); if (sv != null) return `<c r="${ref}" s="3"><v>${sv}</v></c>`; }
      return `<c r="${ref}" t="inlineStr" s="${bold ? 7 : 0}"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
    };
    const sheetXml = (sh) => {
      const cols = sh.columns;
      let r = 1;
      let rowsXml = '';
      if (sh.title) { rowsXml += `<row r="${r}"><c r="A${r}" t="inlineStr" s="6"><is><t>${xmlEsc(sh.title)}</t></is></c></row>`; r++; }
      if (sh.subtitle) { rowsXml += `<row r="${r}"><c r="A${r}" t="inlineStr" s="10"><is><t>${xmlEsc(sh.subtitle)}</t></is></c></row>`; r++; }
      if (sh.title || sh.subtitle) r++;
      const headerRow = r;
      rowsXml += `<row r="${r}">` + cols.map((c, i) => `<c r="${colName(i)}${r}" t="inlineStr" s="1"><is><t>${xmlEsc(c.header)}</t></is></c>`).join('') + '</row>';
      r++;
      for (const row of sh.rows) {
        rowsXml += `<row r="${r}">` + cols.map((c, i) => cell(colName(i) + r, row[i], c.type)).join('') + '</row>';
        r++;
      }
      if (sh.totals) {
        rowsXml += `<row r="${r}">` + cols.map((c, i) => cell(colName(i) + r, sh.totals[i], c.type === 'money' ? 'money' : (i === 0 ? 'text' : c.type), true)).join('') + '</row>';
        r++;
      }
      const colsXml = '<cols>' + cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width || (c.type === 'money' ? 15 : c.type === 'date' ? 12 : 18)}" customWidth="1"/>`).join('') + '</cols>';
      const lastCol = colName(Math.max(0, cols.length - 1));
      const filter = sh.rows.length ? `<autoFilter ref="A${headerRow}:${lastCol}${headerRow + sh.rows.length}"/>` : '';
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${headerRow}" topLeftCell="A${headerRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${colsXml}<sheetData>${rowsXml}</sheetData>${filter}</worksheet>`;
    };
    const names = sheets.map((s, i) => safeName(s.name, i));
    const files = [
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
      { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
      { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>SITEPILOT ChangeOrder</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xmlEsc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: 'xl/styles.xml', data: styles },
      ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) })),
    ];
    const z = U.zip(files);
    return new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };
})(window.SP);
