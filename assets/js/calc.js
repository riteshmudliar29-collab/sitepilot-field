/* SITEPILOT ChangeOrder - financial calculation engine
 * All results are integer cents. Each line is rounded once to the cent, and every
 * total is a sum of already-rounded lines, so a document always adds up exactly.
 */
'use strict';
(function (SP) {
  const U = SP.U;

  const CALC_DEFAULTS = {
    otMult: 1.5,         // overtime multiplier on the base hourly billing rate
    dtMult: 2.0,         // double-time multiplier
    overheadPct: 10,
    profitPct: 10,
    opBase: 'all',       // 'all' = O&P on full direct cost, 'noMaterials' = O&P excludes marked-up material
    profitBase: 'direct',// 'direct' = profit on direct cost, 'directPlusOverhead' = profit on direct + overhead (compounded)
    taxPct: 0,
    taxBase: 'none',     // 'none' | 'materials' | 'subtotal'
  };

  function cfg(doc) {
    const c = Object.assign({}, CALC_DEFAULTS, (doc && doc.calc) || {});
    for (const k of ['otMult', 'dtMult', 'overheadPct', 'profitPct', 'taxPct']) c[k] = U.num(c[k]);
    return c;
  }

  function labourLine(l, c) {
    const w = U.num(l.workers);
    const rate = U.num(l.rate);
    const regH = U.num(l.reg), otH = U.num(l.ot), dtH = U.num(l.dt);
    const regC = U.rcc(w * regH * rate * 100);
    const otC = U.rcc(w * otH * rate * c.otMult * 100);
    const dtC = U.rcc(w * dtH * rate * c.dtMult * 100);
    return { regC, otC, dtC, totalC: regC + otC + dtC, hours: w * (regH + otH + dtH), regHours: w * regH, otHours: w * otH, dtHours: w * dtH };
  }
  function materialLine(m) {
    const costC = U.rcc(U.num(m.qty) * U.num(m.unitPrice) * 100);
    const markupC = U.pctOf(costC, m.markupPct);
    return { costC, markupC, totalC: costC + markupC };
  }
  function equipmentLine(e) {
    const totalC = U.rcc(U.num(e.qty) * U.num(e.hours) * U.num(e.rate) * 100);
    return { totalC };
  }

  function compute(doc) {
    const c = cfg(doc);
    const labour = (doc.labour || []).map((l) => labourLine(l, c));
    const materials = (doc.materials || []).map(materialLine);
    const equipment = (doc.equipment || []).map(equipmentLine);
    const sum = (arr, k) => arr.reduce((s, x) => s + x[k], 0);
    const ex = doc.extras || {};
    const extras = {
      freightC: U.toCents(ex.freight), rentalC: U.toCents(ex.rental),
      disposalC: U.toCents(ex.disposal), otherC: U.toCents(ex.other),
    };
    const t = {
      labourRegC: sum(labour, 'regC'),
      labourOtC: sum(labour, 'otC'),
      labourDtC: sum(labour, 'dtC'),
      materialCostC: sum(materials, 'costC'),
      materialMarkupC: sum(materials, 'markupC'),
      equipmentC: sum(equipment, 'totalC'),
      extrasC: extras.freightC + extras.rentalC + extras.disposalC + extras.otherC,
      labourHours: labour.reduce((s, x) => s + x.hours, 0),
    };
    t.labourC = t.labourRegC + t.labourOtC + t.labourDtC;
    t.materialC = t.materialCostC + t.materialMarkupC;
    t.directC = t.labourC + t.materialC + t.equipmentC + t.extrasC;
    t.opBaseC = c.opBase === 'noMaterials' ? t.directC - t.materialC : t.directC;
    t.overheadC = U.pctOf(t.opBaseC, c.overheadPct);
    t.profitBaseC = c.profitBase === 'directPlusOverhead' ? t.opBaseC + t.overheadC : t.opBaseC;
    t.profitC = U.pctOf(t.profitBaseC, c.profitPct);
    t.subtotalC = t.directC + t.overheadC + t.profitC;
    t.taxBaseC = c.taxBase === 'materials' ? t.materialC : c.taxBase === 'subtotal' ? t.subtotalC : 0;
    t.taxC = c.taxBase === 'none' ? 0 : U.pctOf(t.taxBaseC, c.taxPct);
    t.grandC = t.subtotalC + t.taxC;
    return { cfg: c, labour, materials, equipment, extras, t };
  }

  // Human-readable explanation of each step (shown in the app for transparency)
  function explain(doc) {
    const r = compute(doc), c = r.cfg, t = r.t, m = U.money;
    const opTxt = c.opBase === 'noMaterials' ? 'direct cost excluding materials' : 'direct cost';
    return [
      ['1. Regular-time labor', 'workers × regular hours × rate', t.labourRegC],
      ['2. Overtime labor', `workers × OT hours × rate × ${c.otMult}`, t.labourOtC],
      ['3. Double-time labor', `workers × DT hours × rate × ${c.dtMult}`, t.labourDtC],
      ['4. Material cost', 'quantity × unit price', t.materialCostC],
      ['5. Material markup', 'material cost × line markup %', t.materialMarkupC],
      ['6. Equipment', 'quantity × hours × hourly rate', t.equipmentC],
      ['7. Additional expenses', 'freight + rental + disposal + other', t.extrasC],
      ['8. Direct cost', 'sum of lines 1–7', t.directC],
      ['9. Overhead', `${U.fmtNum(c.overheadPct)}% of ${opTxt} (${m(t.opBaseC)})`, t.overheadC],
      ['10. Profit', `${U.fmtNum(c.profitPct)}% of ${c.profitBase === 'directPlusOverhead' ? opTxt + ' + overhead' : opTxt} (${m(t.profitBaseC)})`, t.profitC],
      ['11. Subtotal', 'direct cost + overhead + profit', t.subtotalC],
      ['12. Tax', c.taxBase === 'none' ? 'not applied' : `${U.fmtNum(c.taxPct)}% of ${c.taxBase === 'materials' ? 'materials incl. markup' : 'subtotal'} (${m(t.taxBaseC)})`, t.taxC],
      ['13. Grand total', 'subtotal + tax', t.grandC],
    ];
  }

  SP.Calc = { CALC_DEFAULTS, cfg, compute, explain, labourLine, materialLine, equipmentLine };
})(window.SP);
