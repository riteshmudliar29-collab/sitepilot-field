/* SITEPILOT ChangeOrder - sample (demo) workspace. Every record is flagged sample:true. */
'use strict';
(function (SP) {
  const U = SP.U;

  // dates relative to "today" so the demo dashboard always looks current
  function d(monthsBack, day) {
    const now = new Date();
    const x = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
    const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    let dd = Math.min(day, last);
    if (monthsBack === 0) dd = Math.min(dd, now.getDate());
    x.setDate(dd);
    return U.iso(x);
  }
  const at = (iso, h) => new Date(U.parseDate(iso).getTime() + (h || 9) * 3600000).toISOString();

  const LOGO = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96" viewBox="0 0 320 96"><rect x="4" y="12" width="72" height="72" rx="16" fill="#0B1F3A"/><path d="M46 22 28 54h14l-6 22 20-34H42l4-20z" fill="#FBBF24"/><text x="92" y="52" font-family="Segoe UI,Arial,sans-serif" font-size="30" font-weight="700" fill="#0B1F3A">BRIGHTLINE</text><text x="93" y="76" font-family="Segoe UI,Arial,sans-serif" font-size="15" letter-spacing="4" fill="#1F5BD8">ELECTRIC CO.</text></svg>`);
  const sig = (name) => 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="110" viewBox="0 0 360 110"><text x="14" y="72" font-family="'Segoe Script','Brush Script MT','Lucida Handwriting',cursive" font-size="40" fill="#0B1F3A">${name.replace(/[<&>]/g, '')}</text><path d="M14 86 C 90 78, 200 92, 330 80" stroke="#0B1F3A" stroke-width="2" fill="none"/></svg>`);

  function build() {
    const settings = SP.Store.defaultSettings();
    settings.company = {
      name: 'Brightline Electric Co.',
      address: '2210 Industrial Blvd, Suite 4\nColumbus, OH 43219',
      phone: '(614) 555-0142', email: 'office@brightline-electric.example', website: 'www.brightline-electric.example',
      license: 'Electrical Contractor Lic. #EC-000000 (sample)', logo: LOGO,
    };
    settings.sampleCompany = true;
    settings.rates.taxPct = 7.5;
    settings.rates.taxBase = 'materials';
    settings.numbering = { tmPrefix: 'TM-', tmNext: 1011, coPrefix: 'CO-', coNext: 109 };

    const cust = (id, name, contact, email, phone, bill, proj, ref, notes) => ({ id, name, contact, email, phone, billingAddress: bill, projectAddress: proj, ref, notes, sample: true, created: at(d(6, 1)), updated: at(d(6, 1)) });
    const customers = [
      cust('s_c1', 'Hartwell Builders Inc.', 'Dana Whitfield, Sr. Project Manager', 'dwhitfield@hartwell.example', '(614) 555-0187', '880 Polaris Pkwy\nWesterville, OH 43082', '455 Riverside Dr, Columbus, OH 43215', 'HB-VEND-2291', 'General contractor. Submit CO proposals to PM by email; COs over $10k need owner sign-off.'),
      cust('s_c2', 'Copperline Industrial Group', 'Marcus Lee, Facilities Director', 'mlee@copperline.example', '(937) 555-0114', '3100 Commerce Way\nDayton, OH 45414', '7600 Logistics Blvd, Groveport, OH 43125', 'CIG-PO-55810', 'Owner-direct contract. Requires PO number on every invoice.'),
      cust('s_c3', 'Summit Ridge Construction', 'Priya Natarajan, Project Engineer', 'pnatarajan@summitridge.example', '(740) 555-0163', '15 Ridgeview Ct\nDelaware, OH 43015', 'Maple Grove Townhomes, Lewis Center, OH 43035', 'SRC-1042', 'Residential GC. Prefers T&M tickets signed daily by superintendent.'),
      cust('s_c4', 'Lakeshore Medical Partners', 'Alex Romero, Owner Representative', 'aromero@lakeshoremed.example', '(614) 555-0129', '200 Lakeshore Plaza\nColumbus, OH 43215', '', 'LMP-OWNER', 'Owner of the Riverside MOB project. Copy on change orders over $25k.'),
      cust('s_c5', 'Maple Grove Residential LLC', 'Jordan Kim, Development Manager', 'jkim@maplegroveres.example', '(614) 555-0175', '42 Maple Grove Blvd\nLewis Center, OH 43035', '', '', 'Developer. Prospective service work customer.'),
    ];

    const proj = (id, name, number, customerId, pm, address, contract, contractNo, start, end, description, status) => ({ id, name, number, customerId, pm, address, contractC: contract * 100, contractNo, start, end, description, status, sample: true, created: at(start), updated: at(start) });
    const projects = [
      proj('s_p1', 'Riverside Medical Office Building – Electrical Fit-Out', '24-118', 's_c1', 'Chris Delgado', '455 Riverside Dr, Columbus, OH 43215', 1284500, 'HB-SUB-24-0457', d(7, 3), d(-4, 28), '3-story, 42,000 sq ft medical office building. Complete electrical, lighting, fire alarm rough-in and low-voltage pathways.', 'Active'),
      proj('s_p2', 'Copperline Distribution Center Expansion', '24-131', 's_c2', 'Morgan Ellis', '7600 Logistics Blvd, Groveport, OH 43125', 2465000, 'CIG-2024-EX-02', d(6, 10), d(-6, 15), '180,000 sq ft warehouse expansion: 480V distribution, high-bay LED lighting, dock equipment and conveyor power.', 'Active'),
      proj('s_p3', 'Maple Grove Townhomes Phase 2', '25-007', 's_c3', 'Chris Delgado', 'Maple Grove Townhomes, Lewis Center, OH 43035', 612800, 'SRC-MG2-ELEC', d(5, 5), d(-3, 30), '24 townhome units in 4 buildings: services, unit wiring, site lighting and EV-ready garages.', 'Active'),
    ];

    const L = (employee, classification, workers, reg, ot, dt, rate) => ({ employee, classification, workers, reg, ot, dt, rate });
    const M = (desc, qty, unit, unitPrice, markupPct) => ({ desc, qty, unit, unitPrice, markupPct: markupPct == null ? 15 : markupPct });
    const E = (desc, qty, hours, rate) => ({ desc, qty, hours, rate });
    const X = (freight, rental, disposal, other, otherNote) => ({ freight: freight || 0, rental: rental || 0, disposal: disposal || 0, other: other || 0, otherNote: otherNote || '' });
    const calc = { otMult: 1.5, dtMult: 2, overheadPct: 10, profitPct: 10, opBase: 'all', profitBase: 'direct', taxPct: 7.5, taxBase: 'materials' };
    const ticket = (id, number, projectId, date, o) => Object.assign({
      id, number, projectId, date, location: '', description: '', reason: '', reasonDetail: '', scopeRef: '', requestedBy: '', preparedBy: 'Chris Delgado', weather: '',
      labour: [], materials: [], equipment: [], extras: X(), calc: U.clone(calc), notes: '',
      ack: { checked: false, name: '', title: '', date: '', sig: '' }, supSig: { name: '', date: '', sig: '' },
      status: 'Draft', coId: '', sample: true, created: at(date, 15), updated: at(date, 16),
    }, o);
    const signed = (date, cname, ctitle, sname) => ({
      ack: { checked: true, name: cname, title: ctitle, date, sig: sig(cname) },
      supSig: { name: sname, date, sig: sig(sname) },
    });

    const tickets = [
      ticket('s_t1', 'TM-1001', 's_p1', d(5, 12), Object.assign({
        location: '2nd floor, exam rooms 204–212', description: 'Install 12 additional 20A duplex receptacles in exam rooms 204–212 per ASI-04, including MC branch circuits from panel LP-2A.',
        reason: 'Owner design change', reasonDetail: 'ASI-04 added receptacles at casework not shown on bid drawings E2.01.', scopeRef: 'Drawings E2.01 rev 2; Spec 26 27 26', requestedBy: 'Dana Whitfield (Hartwell Builders)', weather: 'Indoors – n/a',
        labour: [L('R. Alvarez', 'Journeyman Electrician', 2, 8, 0, 0, 98), L('T. Nguyen', 'Apprentice Electrician', 1, 8, 0, 0, 62)],
        materials: [M('20A duplex receptacle, spec grade, white', 12, 'ea', 4.85), M('MC cable 12/2 w/ ground', 450, 'ft', 1.18), M('4" square box w/ mud ring', 12, 'ea', 3.4), M('Fittings, connectors & supports', 1, 'lot', 86)],
        equipment: [E('Scissor lift 19–26 ft', 1, 8, 22)], status: 'Converted', coId: 's_co1',
      }, signed(d(5, 12), 'Dana Whitfield', 'Sr. Project Manager', 'Chris Delgado'))),
      ticket('s_t2', 'TM-1002', 's_p1', d(4, 8), Object.assign({
        location: 'Level 2 electrical room 2E', description: 'Relocate panelboard LP-2B 6 ft east to clear new mechanical duct route. Extend feeders and 18 branch circuits.',
        reason: 'Unforeseen site condition', reasonDetail: 'Mechanical duct main conflicts with panel location shown on E4.02; field-coordinated with HVAC sub.', scopeRef: 'E4.02 Panel layout', requestedBy: 'Site superintendent (Hartwell)',
        labour: [L('M. Brooks', 'Foreman', 1, 4, 2, 0, 112), L('R. Alvarez / K. Patel', 'Journeyman Electrician', 2, 10, 2, 0, 98)],
        materials: [M('1-1/4" EMT conduit', 60, 'ft', 2.65), M('#4 THHN copper', 400, 'ft', 1.42), M('12x12x6 junction box, NEMA 1', 1, 'ea', 68), M('Wire nuts, lugs & labels', 1, 'lot', 54)],
        equipment: [E('Service truck', 1, 10, 28)], extras: X(0, 0, 120, 0),
        status: 'Converted', coId: 's_co2',
      }, signed(d(4, 8), 'Site Superintendent', 'Hartwell Builders', 'Chris Delgado'))),
      ticket('s_t3', 'TM-1003', 's_p1', d(2, 14), Object.assign({
        location: 'Corridor 1C ceiling space', description: 'Emergency weekend repair of 200A feeder damaged by drywall contractor screw penetrations. Pulled new conductors and spliced in accessible pull box.',
        reason: 'Work by others / damage', reasonDetail: 'Damage caused by drywall subcontractor; backcharge requested.', requestedBy: 'Dana Whitfield (Hartwell Builders)', weather: 'Indoors – n/a',
        labour: [L('M. Brooks', 'Foreman', 1, 0, 0, 6, 112), L('R. Alvarez / K. Patel', 'Journeyman Electrician', 2, 0, 0, 6, 98)],
        materials: [M('#2/0 THHN copper', 300, 'ft', 4.1), M('Insulated splice kit 2/0', 3, 'ea', 45)],
        equipment: [E('Scissor lift 19–26 ft', 1, 6, 22)],
        status: 'Converted', coId: 's_co5',
      }, signed(d(2, 14), 'Weekend Superintendent', 'Hartwell Builders', 'Mason Brooks'))),
      ticket('s_t4', 'TM-1004', 's_p1', d(0, 3), {
        location: '1st floor main corridor', description: 'Add 6 LED 2x4 troffers in main corridor where architect revised ceiling grid.',
        reason: 'Customer / GC request', reasonDetail: 'Revised RCP issued with ASI-07.', requestedBy: 'Dana Whitfield',
        labour: [L('K. Patel', 'Journeyman Electrician', 1, 6, 0, 0, 98)],
        materials: [M('LED 2x4 troffer 4000K, 40W', 6, 'ea', 118), M('Fixture whip 6 ft', 6, 'ea', 14.5)],
        status: 'Draft',
      }),
      ticket('s_t5', 'TM-1005', 's_p2', d(5, 20), Object.assign({
        location: 'Area C, conveyor line 3', description: 'Furnish and install new 480V, 100A feed to added conveyor motor control center MCC-3, including fused disconnect.',
        reason: 'Owner design change', reasonDetail: 'Owner added conveyor line 3 after bid.', scopeRef: 'Bulletin #3', requestedBy: 'Marcus Lee (Copperline)',
        labour: [L('Crew A', 'Journeyman Electrician', 3, 16, 0, 0, 98), L('Crew A', 'Apprentice Electrician', 2, 16, 0, 0, 62)],
        materials: [M('2" rigid galvanized conduit', 180, 'ft', 9.8), M('#1/0 THHN copper', 800, 'ft', 3.95), M('100A fused disconnect, NEMA 12, 480V', 1, 'ea', 640), M('Strut, hangers & fittings', 1, 'lot', 310)],
        equipment: [E('Boom lift 40–45 ft', 1, 16, 55), E('Cable puller / tugger', 1, 6, 35)],
        status: 'Converted', coId: 's_co3',
      }, signed(d(5, 20), 'Marcus Lee', 'Facilities Director', 'Morgan Ellis'))),
      ticket('s_t6', 'TM-1006', 's_p2', d(3, 9), Object.assign({
        location: 'North parking lot', description: 'Relocate 3 site lighting poles and re-route underground conduit due to revised grading and curb layout.',
        reason: 'Drawing / specification conflict', reasonDetail: 'Civil revision C-3 moved curb line 12 ft.', requestedBy: 'Marcus Lee (Copperline)', weather: 'Clear, 61°F',
        labour: [L('Crew B', 'Journeyman Electrician', 2, 12, 0, 0, 98), L('Crew B', 'Helper / Laborer', 1, 12, 0, 0, 48)],
        materials: [M('1-1/2" Sch 40 PVC conduit', 240, 'ft', 1.65), M('#6 XHHW copper', 750, 'ft', 0.98), M('Concrete for pole bases', 3, 'cu yd', 165)],
        equipment: [E('Trencher', 1, 6, 45), E('Service truck', 1, 12, 28)], extras: X(0, 350, 180, 0),
        status: 'Converted', coId: 's_co4',
      }, signed(d(3, 9), 'Marcus Lee', 'Facilities Director', 'Morgan Ellis'))),
      ticket('s_t7', 'TM-1007', 's_p2', d(1, 6), Object.assign({
        location: 'Dock doors 14–22', description: 'Add receptacles and control circuits for 9 additional dock levelers and door operators.',
        reason: 'Customer / GC request', reasonDetail: 'Owner added dock equipment package.', requestedBy: 'Marcus Lee (Copperline)',
        labour: [L('Crew A', 'Journeyman Electrician', 2, 20, 4, 0, 98), L('Crew A', 'Apprentice Electrician', 1, 20, 4, 0, 62)],
        materials: [M('3/4" EMT conduit', 520, 'ft', 0.92), M('#10 THHN copper', 1600, 'ft', 0.31), M('30A disconnect, NEMA 3R', 9, 'ea', 96), M('Fittings & supports', 1, 'lot', 240)],
        equipment: [E('Scissor lift 19–26 ft', 1, 24, 22)], extras: X(85, 0, 0, 0),
        status: 'Converted', coId: 's_co6',
      }, signed(d(1, 6), 'Marcus Lee', 'Facilities Director', 'Morgan Ellis'))),
      ticket('s_t8', 'TM-1008', 's_p2', d(0, 2), Object.assign({
        location: 'Battery charging room', description: 'Install 4 additional 208V 30A circuits for forklift chargers.',
        reason: 'Customer / GC request', requestedBy: 'Marcus Lee (Copperline)',
        labour: [L('K. Patel', 'Journeyman Electrician', 1, 8, 0, 0, 98)],
        materials: [M('3/4" EMT conduit', 140, 'ft', 0.92), M('#10 THHN copper', 600, 'ft', 0.31), M('30A 2-pole breaker', 4, 'ea', 38)],
        status: 'Submitted',
      }, signed(d(0, 2), 'Marcus Lee', 'Facilities Director', 'Morgan Ellis'))),
      ticket('s_t9', 'TM-1009', 's_p3', d(2, 22), Object.assign({
        location: 'Building B, Unit 14', description: 'Upgrade unit 14 service from 150A to 200A including new meter base, panel and SER cable, at buyer request.',
        reason: 'Customer / GC request', reasonDetail: 'Home buyer option request via builder.', requestedBy: 'Priya Natarajan (Summit Ridge)',
        labour: [L('J. Ortiz', 'Journeyman Electrician', 1, 10, 0, 0, 98), L('A. Chen', 'Apprentice Electrician', 1, 10, 0, 0, 62)],
        materials: [M('200A meter/main combo', 1, 'ea', 385), M('4/0 Al SER cable', 45, 'ft', 6.2), M('200A load center 40-space', 1, 'ea', 260)],
        status: 'Converted', coId: 's_co7',
      }, signed(d(2, 22), 'Priya Natarajan', 'Project Engineer', 'Chris Delgado'))),
      ticket('s_t10', 'TM-1010', 's_p3', d(0, 4), {
        location: 'Building D garages', description: 'Pre-wire 6 garages for Level 2 EV chargers (50A circuits, NEMA 14-50 receptacles).',
        reason: 'Owner design change', requestedBy: 'Priya Natarajan (Summit Ridge)',
        labour: [L('J. Ortiz', 'Journeyman Electrician', 1, 12, 0, 0, 98), L('A. Chen', 'Apprentice Electrician', 1, 12, 0, 0, 62)],
        materials: [M('6/3 NM-B cable', 330, 'ft', 3.15), M('NEMA 14-50 receptacle', 6, 'ea', 24), M('50A 2-pole breaker', 6, 'ea', 22)],
        status: 'Draft',
      }),
    ];

    const settingsDocs = settings.docs;
    const co = (id, number, ticketIds, o) => {
      const tks = ticketIds.map((x) => tickets.find((t) => t.id === x));
      const base = {
        id, number, projectId: tks[0] ? tks[0].projectId : o.projectId, date: tks[0] ? tks[0].date : o.date,
        title: tks[0] ? tks[0].description.split('.')[0] : '', description: tks.map((t) => t.description + (t.location ? '\nLocation: ' + t.location : '')).join('\n\n'),
        reason: tks[0] ? tks[0].reason : '', reasonDetail: tks[0] ? tks[0].reasonDetail : '', ticketIds,
        labour: [].concat(...tks.map((t) => U.clone(t.labour))), materials: [].concat(...tks.map((t) => U.clone(t.materials))),
        equipment: [].concat(...tks.map((t) => U.clone(t.equipment))), extras: tks[0] ? U.clone(tks[0].extras) : X(),
        calc: U.clone(calc), scheduleDays: 0, scheduleNote: '', exclusions: settingsDocs.exclusions, assumptions: settingsDocs.assumptions,
        paymentTerms: settingsDocs.paymentTerms, validityDays: 30, notes: '', status: 'Draft', history: [], submission: null, approval: null,
        rejection: null, invoice: null, payments: [], sample: true,
      };
      const r = Object.assign(base, o);
      r.created = at(r.date, 17); r.updated = at(r.date, 17);
      return r;
    };
    const h = (status, date, note, from) => ({ status, date, at: at(date, 11), note: note || '', from: from || '' });
    const total = (c) => SP.Calc.compute(c).t.grandC;

    const cos = [];
    // CO-101: fully paid
    let c1 = co('s_co1', 'CO-101', ['s_t1'], { title: 'Additional exam room receptacles per ASI-04', scheduleDays: 0, scheduleNote: 'No impact to overall schedule.' });
    c1.status = 'Paid';
    c1.submission = { date: d(5, 14), to: 'Dana Whitfield' };
    c1.approval = { date: d(5, 21), by: 'Dana Whitfield, Hartwell Builders', amountC: total(c1), ref: 'HB CO #07' };
    c1.invoice = { number: 'INV-2291', date: d(4, 2), dueDate: U.addDays(d(4, 2), 30), amountC: total(c1) };
    c1.payments = [{ id: 's_pay1', date: d(3, 1), amountC: total(c1), method: 'Check', ref: 'Chk 40418' }];
    c1.history = [h('Draft', d(5, 13), 'Change order created'), h('Submitted', d(5, 14), 'Emailed to GC PM', 'Draft'), h('Approved', d(5, 21), 'Approved as submitted', 'Submitted'), h('Invoiced', d(4, 2), 'Invoice INV-2291', 'Approved'), h('Paid', d(3, 1), 'Paid in full, check 40418', 'Invoiced')];
    cos.push(c1);
    // CO-102: invoiced, partially paid
    let c2 = co('s_co2', 'CO-102', ['s_t2'], { title: 'Relocate panelboard LP-2B for duct conflict', scheduleDays: 2, scheduleNote: '2 working days added to Level 2 rough-in milestone.' });
    c2.status = 'Invoiced';
    c2.submission = { date: d(4, 10), to: 'Dana Whitfield' };
    const c2amt = U.rcc(total(c2) - 25000);
    c2.approval = { date: d(4, 24), by: 'Dana Whitfield, Hartwell Builders', amountC: c2amt, ref: 'HB CO #09 (negotiated -$250)' };
    c2.invoice = { number: 'INV-2307', date: d(3, 5), dueDate: U.addDays(d(3, 5), 30), amountC: c2amt };
    c2.payments = [{ id: 's_pay2', date: d(2, 6), amountC: Math.round(c2amt * 0.6), method: 'ACH', ref: 'ACH 88123' }];
    c2.history = [h('Draft', d(4, 9), 'Change order created'), h('Submitted', d(4, 10), '', 'Draft'), h('Under Review', d(4, 15), 'GC reviewing with owner', 'Submitted'), h('Approved', d(4, 24), 'Approved at reduced amount after negotiation', 'Under Review'), h('Invoiced', d(3, 5), 'Invoice INV-2307', 'Approved'), h('Invoiced', d(2, 6), 'Partial payment received (60%)', 'Invoiced')];
    cos.push(c2);
    // CO-103: work in progress
    let c3 = co('s_co3', 'CO-103', ['s_t5'], { title: 'New 480V feed to conveyor MCC-3', scheduleDays: 5, scheduleNote: 'Area C energization moves 5 days; no impact to substantial completion.' });
    c3.status = 'Work in Progress';
    c3.submission = { date: d(5, 22), to: 'Marcus Lee' };
    c3.approval = { date: d(4, 3), by: 'Marcus Lee, Copperline Industrial', amountC: total(c3), ref: 'PO 55810-03' };
    c3.history = [h('Draft', d(5, 21), 'Change order created'), h('Submitted', d(5, 22), '', 'Draft'), h('Approved', d(4, 3), 'PO 55810-03 issued', 'Submitted'), h('Work in Progress', d(4, 6), 'Crew mobilised', 'Approved')];
    cos.push(c3);
    // CO-104: approved, not yet invoiced
    let c4 = co('s_co4', 'CO-104', ['s_t6'], { title: 'Relocate site lighting poles for grading revision', scheduleDays: 0 });
    c4.status = 'Approved';
    c4.submission = { date: d(3, 11), to: 'Marcus Lee' };
    c4.approval = { date: d(2, 2), by: 'Marcus Lee, Copperline Industrial', amountC: total(c4), ref: 'PO 55810-04' };
    c4.history = [h('Draft', d(3, 10), 'Change order created'), h('Submitted', d(3, 11), '', 'Draft'), h('Approved', d(2, 2), '', 'Submitted')];
    cos.push(c4);
    // CO-105: under review (after a revision request)
    let c5 = co('s_co5', 'CO-105', ['s_t3'], { title: 'Emergency feeder repair – damage by others', scheduleNote: 'No schedule impact; work performed on weekend.' });
    c5.status = 'Under Review';
    c5.submission = { date: d(1, 3), to: 'Dana Whitfield' };
    c5.history = [h('Draft', d(2, 15), 'Change order created'), h('Submitted', d(2, 16), '', 'Draft'), h('Revision Requested', d(2, 24), 'GC asked for photos and drywall sub backcharge reference', 'Submitted'), h('Submitted', d(1, 3), 'Resubmitted with photos', 'Revision Requested'), h('Under Review', d(1, 8), 'Forwarded to drywall subcontractor for backcharge', 'Submitted')];
    cos.push(c5);
    // CO-106: submitted
    let c6 = co('s_co6', 'CO-106', ['s_t7'], { title: 'Dock door receptacles and controls (doors 14–22)', scheduleDays: 3, scheduleNote: '3 days for dock equipment connections, concurrent with other trades.' });
    c6.status = 'Submitted';
    c6.submission = { date: d(1, 9), to: 'Marcus Lee' };
    c6.history = [h('Draft', d(1, 8), 'Change order created'), h('Submitted', d(1, 9), 'Emailed with T&M ticket TM-1007', 'Draft')];
    cos.push(c6);
    // CO-107: rejected
    let c7 = co('s_co7', 'CO-107', ['s_t9'], { title: 'Unit 14 service upgrade to 200A' });
    c7.status = 'Rejected';
    c7.submission = { date: d(2, 23), to: 'Priya Natarajan' };
    c7.rejection = { date: d(1, 2), reason: 'Buyer cancelled the upgrade option. Builder will not pay for material already ordered.' };
    c7.history = [h('Draft', d(2, 22), 'Change order created'), h('Submitted', d(2, 23), '', 'Draft'), h('Rejected', d(1, 2), 'Buyer cancelled the option', 'Submitted')];
    cos.push(c7);
    // CO-108: manual draft proposal (no T&M ticket)
    let c8 = co('s_co8', 'CO-108', [], {
      projectId: 's_p3', date: d(0, 5), title: 'Add exterior soffit lighting – Building C',
      description: 'Furnish and install 16 LED soffit downlights on Building C front elevations with photocell control, per builder request dated this week.',
      reason: 'Customer / GC request', reasonDetail: 'Builder upgrading front elevation lighting package.',
      labour: [L('Crew C', 'Journeyman Electrician', 2, 14, 0, 0, 98), L('Crew C', 'Apprentice Electrician', 1, 14, 0, 0, 62)],
      materials: [M('LED 4" soffit downlight, wet location', 16, 'ea', 42), M('14/2 NM-B cable', 500, 'ft', 0.62), M('Photocell & contactor', 4, 'ea', 58)],
      equipment: [E('Scissor lift 19–26 ft', 1, 8, 22)], scheduleDays: 2, scheduleNote: 'Can be completed before Building C final.',
    });
    c8.history = [h('Draft', d(0, 5), 'Change order created')];
    cos.push(c8);

    const activity = [];
    for (const c of cos) for (const e of c.history) activity.push({ id: U.uid('act'), at: e.at, text: `${c.number} ${e.from ? 'moved to ' + e.status : 'created'}${e.note ? ' – ' + e.note : ''}`, ref: '#/cos/' + c.id, sample: true });
    for (const t of tickets) activity.push({ id: U.uid('act'), at: t.created, text: `T&M ticket ${t.number} created`, ref: '#/tickets/' + t.id, sample: true });
    activity.sort((a, b) => (a.at < b.at ? 1 : -1));
    return { settings, customers, projects, tickets, cos, activity };
  }

  SP.Sample = {
    build,
    async load() {
      const s = build();
      const cur = await SP.Store.exportData();
      const D = cur.data;
      const strip = (arr) => (arr || []).filter((x) => !x.sample);
      const metaSettings = D.meta.find((m) => m.id === 'settings');
      let settings = s.settings;
      if (metaSettings && metaSettings.company && metaSettings.company.name && !metaSettings.sampleCompany) settings = metaSettings; // keep a real company profile
      const ws = D.meta.find((m) => m.id === 'workspace') || { id: 'workspace', created: U.nowISO() };
      ws.initialized = true;
      const data = {
        meta: [settings, ws],
        customers: strip(D.customers).concat(s.customers), projects: strip(D.projects).concat(s.projects),
        tickets: strip(D.tickets).concat(s.tickets), cos: strip(D.cos).concat(s.cos), activity: strip(D.activity).concat(s.activity),
        files: D.files.filter((f) => !/^s_/.test(f.owner)),
      };
      await SP.DB.replaceAll(data);
      await SP.Store.load();
    },
  };
})(window.SP);
