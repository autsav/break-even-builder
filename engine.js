/* Restaurant break-even calculation engine.
 * Pure calculation: no DOM, no dependencies, no ES modules. See CONTRACT.md.
 * Browser: defines global BEP. Node: module.exports = BEP.
 */
var BEP = (function () {
  'use strict';

  var LINEAR_SCAN_LIMIT = 200000;
  var MIX_TOLERANCE = 0.5;

  var ADMIN_KEYS = [
    'tradeLicence', 'foodSafety', 'liquorLicence', 'insurance', 'accounting', 'legal',
    'banking', 'pos', 'internet', 'music', 'security', 'pestControl', 'waste', 'amc',
    'depreciation', 'staffAccommodation', 'otherBuffer', 'otherFixed'
  ];

  var NUMERIC_KEYS = [
    'daysOpen', 'maxDailyCovers', 'grossSpend', 'vatRate',
    'mixDineIn', 'mixAggregator', 'mixDirect', 'mixTakeaway',
    'foodCostPct', 'aggCommissionPct', 'cardFeePct', 'cashSharePct', 'discountPct',
    'localFeePct', 'corpTaxPct', 'corpTaxThreshold',
    'packagingPct', 'smallwaresPct', 'maintenancePct', 'amenitiesPct', 'mgmtFeePct',
    'areaIndoor', 'areaOutdoor', 'rentIndoor', 'rentOutdoor', 'serviceCharge', 'chilledWater',
    'marketingContribPct', 'torPct',
    'payroll', 'payrollExtras', 'utilities', 'marketing', 'retainer',
    'stepUp50Pct', 'stepUp75Pct'
  ].concat(ADMIN_KEYS);

  var SCENARIOS = [
    { key: 'spendDown10', label: 'Spend per guest down 10%' },
    { key: 'spendUp10', label: 'Spend per guest up 10%' },
    { key: 'foodUp3pts', label: 'Food cost up 3 points' },
    { key: 'rentUp10', label: 'Rent up 10%' },
    { key: 'payrollUp10', label: 'Payroll up 10%' },
    { key: 'aggregatorMixUp10pts', label: 'Aggregator share up 10 points (from dine-in)' },
    { key: 'discountUp5pts', label: 'Average discount up 5 points' }
  ];

  /* Missing / NaN / infinite / negative -> 0. */
  function num(v) {
    if (typeof v === 'string') { v = v.trim() === '' ? NaN : Number(v); }
    if (typeof v !== 'number' || !isFinite(v) || v < 0) { return 0; }
    return v;
  }

  function flag(v) {
    return v === true || v === 1 || v === 'true' || v === 'on' || v === '1';
  }

  function clean(raw) {
    var src = (raw && typeof raw === 'object') ? raw : {};
    var out = {};
    var i;
    for (i = 0; i < NUMERIC_KEYS.length; i++) { out[NUMERIC_KEYS[i]] = num(src[NUMERIC_KEYS[i]]); }
    out.name = typeof src.name === 'string' ? src.name : '';
    out.currency = typeof src.currency === 'string' ? src.currency : '';
    out.localFeeOn = flag(src.localFeeOn);
    out.torOn = flag(src.torOn);
    // A discount or cash share above 100% has no meaning; cap so nothing goes negative.
    if (out.discountPct > 100) { out.discountPct = 100; }
    if (out.cashSharePct > 100) { out.cashSharePct = 100; }
    return out;
  }

  /* Everything that does not depend on the number of covers. `x` is a cleaned input object. */
  function derive(x) {
    var paidGrossPerCover = x.grossSpend * (1 - x.discountPct / 100);
    var netPerCover = paidGrossPerCover / (1 + x.vatRate / 100);

    // Variable costs expressed as % of net revenue (all are proportional to covers).
    var pct = {
      food: x.foodCostPct,
      aggregator: x.aggCommissionPct * x.mixAggregator / 100,
      // card fee is charged on VAT-inclusive takings; paidGross / net = 1 + VAT
      cardFees: x.cardFeePct * (1 - x.cashSharePct / 100) * (1 + x.vatRate / 100),
      localFee: x.localFeeOn ? x.localFeePct : 0,
      packaging: x.packagingPct,
      smallwares: x.smallwaresPct,
      maintenance: x.maintenancePct,
      amenities: x.amenitiesPct,
      mgmtFee: x.mgmtFeePct
    };
    var variablePct = pct.food + pct.aggregator + pct.cardFees + pct.localFee +
      pct.packaging + pct.smallwares + pct.maintenance + pct.amenities + pct.mgmtFee;

    var baseRent = (x.areaIndoor * x.rentIndoor + x.areaOutdoor * x.rentOutdoor) / 12;
    var occupancy = (x.areaIndoor + x.areaOutdoor) * (x.serviceCharge + x.chilledWater) / 12 +
      x.marketingContribPct / 100 * baseRent;
    var payroll = x.payroll + x.payrollExtras;
    var admin = 0;
    var i;
    for (i = 0; i < ADMIN_KEYS.length; i++) { admin += x[ADMIN_KEYS[i]]; }
    var baseFixed = baseRent + occupancy + payroll + x.utilities + x.marketing + x.retainer + admin;

    return {
      paidGrossPerCover: paidGrossPerCover,
      netPerCover: netPerCover,
      pct: pct,
      variablePct: variablePct,
      baseRent: baseRent,
      occupancy: occupancy,
      payroll: payroll,
      admin: admin,
      baseFixed: baseFixed
    };
  }

  /* One P&L row for C covers per month. */
  function rowAt(x, d, coversPerMonth) {
    var C = coversPerMonth;
    var dailyCovers = x.daysOpen > 0 ? C / x.daysOpen : 0;
    var netRevenue = C * d.netPerCover;

    var food = x.foodCostPct / 100 * netRevenue;
    var aggregator = x.aggCommissionPct / 100 * (x.mixAggregator / 100 * netRevenue);
    var cardFees = x.cardFeePct / 100 * (1 - x.cashSharePct / 100) * C * d.paidGrossPerCover;
    var localFee = x.localFeeOn ? x.localFeePct / 100 * netRevenue : 0;
    var otherVariable = (x.packagingPct + x.smallwaresPct + x.maintenancePct +
      x.amenitiesPct + x.mgmtFeePct) / 100 * netRevenue;
    var variableCosts = food + aggregator + cardFees + localFee + otherVariable;

    var rentPayable = x.torOn ? Math.max(d.baseRent, x.torPct / 100 * netRevenue) : d.baseRent;
    var torTopUp = rentPayable - d.baseRent;
    var stepUp =
      d.baseFixed * (dailyCovers > 0.5 * x.maxDailyCovers ? x.stepUp50Pct / 100 : 0) +
      d.baseFixed * (dailyCovers > 0.75 * x.maxDailyCovers ? x.stepUp75Pct / 100 : 0);
    var fixedCosts = d.baseFixed + stepUp + torTopUp;

    var profitPreTax = netRevenue - variableCosts - fixedCosts;
    var tax = x.corpTaxPct / 100 * Math.max(0, profitPreTax * 12 - x.corpTaxThreshold) / 12;

    return {
      dailyCovers: dailyCovers,
      coversPerMonth: C,
      netRevenue: netRevenue,
      variableCosts: variableCosts,
      fixedCosts: fixedCosts,
      profitPreTax: profitPreTax,
      tax: tax,
      profitAfterTax: profitPreTax - tax
    };
  }

  function validate(x, d) {
    var errors = [];
    var mixSum = x.mixDineIn + x.mixAggregator + x.mixDirect + x.mixTakeaway;
    if (Math.abs(mixSum - 100) > MIX_TOLERANCE) {
      errors.push('Sales mix must add up to 100% (it currently adds up to ' +
        (Math.round(mixSum * 100) / 100) + '%).');
    }
    if (x.grossSpend <= 0) { errors.push('Spend per guest must be greater than zero.'); }
    if (x.daysOpen <= 0) { errors.push('Days open per month must be greater than zero.'); }
    if (x.maxDailyCovers <= 0) { errors.push('Maximum daily covers must be greater than zero.'); }
    if (x.grossSpend > 0 && d.netPerCover <= 0) {
      errors.push('The discount leaves no revenue per guest, so break-even cannot be reached.');
    } else if (d.variablePct >= 100) {
      errors.push('Variable costs are ' + (Math.round(d.variablePct * 10) / 10) +
        '% of net revenue. At 100% or more every guest loses money, so break-even cannot be reached.');
    }
    return errors;
  }

  /* Smallest whole C in [1, limit] with profitPreTax >= 0, or null.
   * Small ranges: plain scan. Large ranges: profit is a straight line between the points where a
   * step-up or the turnover-rent top-up switches on, so check every such point (and its
   * neighbours) individually, then bisect inside each straight stretch. No closed form is used;
   * every decision is made by evaluating the real profit function. */
  function findBreakEven(x, d, forceSegments) {
    var limit = Math.ceil(10 * x.maxDailyCovers * x.daysOpen);
    if (!(limit >= 1)) { return null; }
    var profit = function (c) { return rowAt(x, d, c).profitPreTax; };
    var c;

    if (limit <= LINEAR_SCAN_LIMIT && !forceSegments) {
      for (c = 1; c <= limit; c++) {
        if (profit(c) >= 0) { return c; }
      }
      return null;
    }

    var marks = [1, limit];
    var addAround = function (v) {
      if (!isFinite(v)) { return; }
      var f = Math.floor(v);
      var k;
      for (k = f - 2; k <= f + 3; k++) {
        if (k >= 1 && k <= limit) { marks.push(k); }
      }
    };
    addAround(0.5 * x.maxDailyCovers * x.daysOpen);
    addAround(0.75 * x.maxDailyCovers * x.daysOpen);
    if (x.torOn && x.torPct > 0 && d.netPerCover > 0) {
      addAround(d.baseRent / (x.torPct / 100 * d.netPerCover));
    }
    marks.sort(function (a, b) { return a - b; });

    var i;
    for (i = 0; i < marks.length; i++) {
      var a = marks[i];
      if (i > 0 && a === marks[i - 1]) { continue; }
      if (profit(a) >= 0) { return a; }
      if (i + 1 >= marks.length) { break; }
      var lo = a + 1;
      var hi = marks[i + 1] - 1;
      if (lo > hi) { continue; }
      // Straight line on [lo, hi]: if both ends are negative, so is everything between.
      if (profit(lo) >= 0) { return lo; }
      if (profit(hi) < 0) { continue; }
      while (hi - lo > 1) {            // invariant: profit(lo) < 0 <= profit(hi)
        var mid = Math.floor((lo + hi) / 2);
        if (profit(mid) >= 0) { hi = mid; } else { lo = mid; }
      }
      return hi;
    }
    return null;
  }

  function breakEvenFor(x) {
    var d = derive(x);
    var out = {
      reachable: false, withinCeiling: false,
      coversPerMonth: null, coversPerDay: null, netRevenue: null, grossRevenue: null
    };
    if (validate(x, d).length) { return out; }
    var c = findBreakEven(x, d, false);
    if (c === null) { return out; }
    out.reachable = true;
    out.coversPerMonth = c;
    out.coversPerDay = c / x.daysOpen;
    out.withinCeiling = out.coversPerDay <= x.maxDailyCovers;
    out.netRevenue = c * d.netPerCover;
    out.grossRevenue = c * d.paidGrossPerCover;
    return out;
  }

  function copy(x) {
    var o = {};
    var k;
    for (k in x) { if (Object.prototype.hasOwnProperty.call(x, k)) { o[k] = x[k]; } }
    return o;
  }

  function applyScenario(key, base) {
    var s = copy(base);
    if (key === 'spendDown10') { s.grossSpend = base.grossSpend * 0.9; }
    else if (key === 'spendUp10') { s.grossSpend = base.grossSpend * 1.1; }
    else if (key === 'foodUp3pts') { s.foodCostPct = base.foodCostPct + 3; }
    else if (key === 'rentUp10') {
      s.rentIndoor = base.rentIndoor * 1.1;
      s.rentOutdoor = base.rentOutdoor * 1.1;
    }
    else if (key === 'payrollUp10') {
      s.payroll = base.payroll * 1.1;
      s.payrollExtras = base.payrollExtras * 1.1;
    }
    else if (key === 'aggregatorMixUp10pts') {
      var shift = Math.min(10, base.mixDineIn);   // cannot take more than dine-in has
      s.mixAggregator = base.mixAggregator + shift;
      s.mixDineIn = base.mixDineIn - shift;
    }
    else if (key === 'discountUp5pts') { s.discountPct = Math.min(100, base.discountPct + 5); }
    return s;
  }

  var VARIABLE_LABELS = [
    ['food', 'Food cost'], ['aggregator', 'Aggregator commission'], ['cardFees', 'Card fees'],
    ['localFee', 'Local authority fee'], ['packaging', 'Packaging'], ['smallwares', 'Smallwares'],
    ['maintenance', 'Maintenance'], ['amenities', 'Guest amenities'], ['mgmtFee', 'Management fee']
  ];

  function failure(x, errors) {
    return {
      ok: false, errors: errors, currency: x.currency,
      netPerCover: null, contributionMarginPct: null, contributionPerCover: null,
      fixedMonthly: null, breakEven: null, marginOfSafetyPct: null,
      variableBreakdown: [], fixedBreakdown: [], projection: [], scenarios: []
    };
  }

  function computeUnsafe(inputs) {
    var x = clean(inputs);
    var d = derive(x);
    var errors = validate(x, d);
    if (errors.length) { return failure(x, errors); }

    var i;
    var breakEven = breakEvenFor(x);
    var ceilingCovers = x.maxDailyCovers * x.daysOpen;

    var variableBreakdown = [];
    for (i = 0; i < VARIABLE_LABELS.length; i++) {
      variableBreakdown.push({
        key: VARIABLE_LABELS[i][0], label: VARIABLE_LABELS[i][1], pctOfNet: d.pct[VARIABLE_LABELS[i][0]]
      });
    }

    var fixedBreakdown = [
      { key: 'rent', label: 'Base rent', monthly: d.baseRent },
      { key: 'occupancy', label: 'Service charge & occupancy extras', monthly: d.occupancy },
      { key: 'payroll', label: 'Payroll', monthly: d.payroll },
      { key: 'utilities', label: 'Utilities', monthly: x.utilities },
      { key: 'marketing', label: 'Marketing', monthly: x.marketing },
      { key: 'retainer', label: 'Retainers', monthly: x.retainer },
      { key: 'admin', label: 'Admin & compliance', monthly: d.admin }
    ];

    var projection = [];
    for (i = 0; i <= 20; i++) {
      projection.push(rowAt(x, d, (x.maxDailyCovers * i / 20) * x.daysOpen));
      projection[i].dailyCovers = x.maxDailyCovers * i / 20;   // exact, not re-derived
    }

    var scenarios = [];
    for (i = 0; i < SCENARIOS.length; i++) {
      var be = breakEvenFor(applyScenario(SCENARIOS[i].key, x));
      scenarios.push({
        key: SCENARIOS[i].key,
        label: SCENARIOS[i].label,
        breakEvenCoversPerDay: be.coversPerDay,
        breakEvenNetRevenue: be.netRevenue,
        deltaCoversPerDay: (be.reachable && breakEven.reachable)
          ? be.coversPerDay - breakEven.coversPerDay : null,
        reachable: be.reachable
      });
    }

    return {
      ok: true,
      errors: [],
      currency: x.currency,
      netPerCover: d.netPerCover,
      contributionMarginPct: 100 - d.variablePct,
      contributionPerCover: d.netPerCover * (100 - d.variablePct) / 100,
      fixedMonthly: d.baseFixed,
      breakEven: breakEven,
      marginOfSafetyPct: breakEven.reachable
        ? (ceilingCovers - breakEven.coversPerMonth) / ceilingCovers * 100 : null,
      variableBreakdown: variableBreakdown,
      fixedBreakdown: fixedBreakdown,
      projection: projection,
      scenarios: scenarios
    };
  }

  function compute(inputs) {
    try {
      return computeUnsafe(inputs);
    } catch (e) {
      return failure({ currency: '' }, ['The calculation could not be completed. Please check the inputs.']);
    }
  }

  function profitAt(inputs, dailyCovers) {
    try {
      var x = clean(inputs);
      return rowAt(x, derive(x), num(dailyCovers) * x.daysOpen);
    } catch (e) {
      return {
        dailyCovers: 0, coversPerMonth: 0, netRevenue: 0, variableCosts: 0, fixedCosts: 0,
        profitPreTax: 0, tax: 0, profitAfterTax: 0
      };
    }
  }

  return {
    compute: compute,
    profitAt: profitAt,
    // Exposed for tests only: break-even by the large-range method regardless of range size.
    _breakEvenSegmented: function (inputs) {
      var x = clean(inputs);
      return findBreakEven(x, derive(x), true);
    }
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = BEP; }
