/* Run: node engine.test.js   (Node built-ins only) */
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var BEP = require('./engine.js');

var passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('ok ' + passed + ' - ' + name);
}
function close(actual, expected, msg) {
  assert.ok(Math.abs(actual - expected) <= 1e-6 * Math.max(1, Math.abs(expected)),
    (msg || 'value') + ': expected ' + expected + ', got ' + actual);
}
function mk(over) {
  var o = Object.assign({}, SIMPLE);
  return Object.assign(o, over || {});
}
/* profit at a whole number of covers per month, via the public API */
function profitAtMonthly(inputs, coversPerMonth) {
  return BEP.profitAt(inputs, coversPerMonth / inputs.daysOpen).profitPreTax;
}
function assertIsFirstNonNegative(inputs, label) {
  var r = BEP.compute(inputs);
  assert.strictEqual(r.ok, true, label + ': ok');
  assert.strictEqual(r.breakEven.reachable, true, label + ': reachable');
  var c = r.breakEven.coversPerMonth;
  assert.ok(Number.isInteger(c) && c >= 1, label + ': whole covers');
  assert.ok(profitAtMonthly(inputs, c) >= 0, label + ': profit at break-even must be >= 0');
  assert.ok(profitAtMonthly(inputs, c - 1) < 0, label + ': profit one cover below must be < 0');
  return c;
}

/* Simple hand-workable case: no VAT surprises, no card fee, no step-ups, no TOR, no local fee.
 *   net per cover    = 24 / 1.20            = 20
 *   variable         = 30% food             = 6      -> contribution 14 per cover (70%)
 *   base rent        = 1000 sq ft * 12 / 12 = 1000 / month
 *   fixed            = 1000 + 10000 payroll + 1000 utilities = 12000 / month
 *   break-even       = ceil(12000 / 14) = ceil(857.14) = 858 covers / month
 */
var SIMPLE = {
  name: 'Test', currency: 'GBP',
  daysOpen: 30, maxDailyCovers: 100, grossSpend: 24, vatRate: 20,
  mixDineIn: 100, mixAggregator: 0, mixDirect: 0, mixTakeaway: 0,
  foodCostPct: 30, aggCommissionPct: 0, cardFeePct: 0, cashSharePct: 0, discountPct: 0,
  localFeeOn: false, localFeePct: 0, corpTaxPct: 0, corpTaxThreshold: 0,
  packagingPct: 0, smallwaresPct: 0, maintenancePct: 0, amenitiesPct: 0, mgmtFeePct: 0,
  areaIndoor: 1000, areaOutdoor: 0, rentIndoor: 12, rentOutdoor: 0,
  serviceCharge: 0, chilledWater: 0, marketingContribPct: 0, torOn: false, torPct: 0,
  payroll: 10000, payrollExtras: 0, utilities: 1000, marketing: 0, retainer: 0,
  tradeLicence: 0, foodSafety: 0, liquorLicence: 0, insurance: 0, accounting: 0, legal: 0,
  banking: 0, pos: 0, internet: 0, music: 0, security: 0, pestControl: 0, waste: 0, amc: 0,
  depreciation: 0, staffAccommodation: 0, otherBuffer: 0, otherFixed: 0,
  stepUp50Pct: 0, stepUp75Pct: 0
};

/* A busy, everything-switched-on case (UAE-flavoured) for property checks. */
var FULL = {
  name: 'Full', currency: 'AED',
  daysOpen: 30.42, maxDailyCovers: 220, grossSpend: 185, vatRate: 5,
  mixDineIn: 60, mixAggregator: 25, mixDirect: 5, mixTakeaway: 10,
  foodCostPct: 29, aggCommissionPct: 28, cardFeePct: 2.2, cashSharePct: 8, discountPct: 4,
  localFeeOn: true, localFeePct: 7, corpTaxPct: 9, corpTaxThreshold: 375000,
  packagingPct: 1.5, smallwaresPct: 0.6, maintenancePct: 1, amenitiesPct: 0.4, mgmtFeePct: 3,
  areaIndoor: 2400, areaOutdoor: 600, rentIndoor: 260, rentOutdoor: 130,
  serviceCharge: 28, chilledWater: 14, marketingContribPct: 5, torOn: true, torPct: 12,
  payroll: 148000, payrollExtras: 22000, utilities: 14000, marketing: 9000, retainer: 4000,
  tradeLicence: 2500, foodSafety: 600, liquorLicence: 0, insurance: 1800, accounting: 2500,
  legal: 800, banking: 300, pos: 1200, internet: 700, music: 250, security: 900,
  pestControl: 350, waste: 900, amc: 1500, depreciation: 18000, staffAccommodation: 26000,
  otherBuffer: 3000, otherFixed: 1000,
  stepUp50Pct: 6, stepUp75Pct: 5
};

/* ---------- (a) hand-worked simple case ---------- */
test('(a) simple case: break-even = ceil(fixed / contribution per cover) = 858', function () {
  var r = BEP.compute(SIMPLE);
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.errors, []);
  assert.strictEqual(r.currency, 'GBP');
  close(r.netPerCover, 20, 'netPerCover');
  close(r.contributionMarginPct, 70, 'contributionMarginPct');
  close(r.contributionPerCover, 14, 'contributionPerCover');
  close(r.fixedMonthly, 12000, 'fixedMonthly');

  // independent arithmetic, literals only
  var expected = Math.ceil((1000 * 12 / 12 + 10000 + 1000) / ((24 / 1.2) * (1 - 0.30)));
  assert.strictEqual(expected, 858);
  assert.strictEqual(r.breakEven.coversPerMonth, 858);
  assert.strictEqual(r.breakEven.reachable, true);
  assert.strictEqual(r.breakEven.withinCeiling, true);
  close(r.breakEven.coversPerDay, 858 / 30, 'coversPerDay (unrounded)');
  close(r.breakEven.netRevenue, 858 * 20, 'BE net revenue');
  close(r.breakEven.grossRevenue, 858 * 24, 'BE gross revenue');
  close(r.marginOfSafetyPct, (3000 - 858) / 3000 * 100, 'marginOfSafetyPct');
});

test('(a) breakdowns, projection shape and profitAt', function () {
  var r = BEP.compute(SIMPLE);
  assert.deepStrictEqual(r.variableBreakdown.map(function (v) { return v.key; }),
    ['food', 'aggregator', 'cardFees', 'localFee', 'packaging', 'smallwares', 'maintenance', 'amenities', 'mgmtFee']);
  assert.deepStrictEqual(r.fixedBreakdown.map(function (v) { return v.key; }),
    ['rent', 'occupancy', 'payroll', 'utilities', 'marketing', 'retainer', 'admin']);
  close(r.fixedBreakdown.reduce(function (s, v) { return s + v.monthly; }, 0), r.fixedMonthly, 'fixed sum');
  close(r.variableBreakdown.reduce(function (s, v) { return s + v.pctOfNet; }, 0),
    100 - r.contributionMarginPct, 'variable sum');

  assert.strictEqual(r.projection.length, 21);
  assert.strictEqual(r.projection[0].dailyCovers, 0);
  assert.strictEqual(r.projection[20].dailyCovers, 100);
  close(r.projection[1].dailyCovers - r.projection[0].dailyCovers, 5, 'even spacing');
  close(r.projection[0].profitPreTax, -12000, 'profit at zero covers = -fixed');
  // full house: 3000 covers * 14 - 12000 = 30000
  close(r.projection[20].profitPreTax, 30000, 'profit at ceiling');
  close(r.projection[20].netRevenue, 60000, 'net revenue at ceiling');
  close(r.projection[20].variableCosts, 18000, 'variable at ceiling');
  close(r.projection[20].fixedCosts, 12000, 'fixed at ceiling');

  var row = BEP.profitAt(SIMPLE, 50);
  assert.deepStrictEqual(Object.keys(row).sort(), Object.keys(r.projection[10]).sort());
  close(row.coversPerMonth, 1500, 'profitAt coversPerMonth');
  close(row.profitPreTax, 1500 * 14 - 12000, 'profitAt profit');
});

test('variable cost formulas: aggregator on its share only, card fee on VAT-inclusive non-cash takings', function () {
  var inp = mk({ mixDineIn: 60, mixAggregator: 40, aggCommissionPct: 30, cardFeePct: 2, cashSharePct: 25,
    discountPct: 10, localFeeOn: true, localFeePct: 7, packagingPct: 1, mgmtFeePct: 2 });
  var row = BEP.profitAt(inp, 10);            // 300 covers
  // net/cover = 24*0.9/1.2 = 18 ; paid gross/cover = 21.6
  close(row.netRevenue, 300 * 18, 'net revenue');
  var expectedVar = 0.30 * 5400            // food
    + 0.30 * (0.40 * 5400)                 // aggregator commission on aggregator net only
    + 0.02 * 0.75 * 300 * 21.6             // card fee on VAT-inclusive non-cash takings
    + 0.07 * 5400                          // local fee
    + 0.03 * 5400;                         // packaging + mgmt fee
  close(row.variableCosts, expectedVar, 'variable costs');
  var r = BEP.compute(inp);
  close(r.contributionMarginPct, (5400 - expectedVar) / 5400 * 100, 'contribution margin %');
  // local fee off -> not charged
  close(BEP.profitAt(Object.assign({}, inp, { localFeeOn: false }), 10).variableCosts,
    expectedVar - 0.07 * 5400, 'local fee off');
});

test('occupancy extras: service charge + chilled water on total area, marketing contribution on base rent', function () {
  var r = BEP.compute(mk({ areaOutdoor: 200, rentOutdoor: 6, serviceCharge: 3, chilledWater: 1.5, marketingContribPct: 5 }));
  var baseRent = (1000 * 12 + 200 * 6) / 12;                 // 1100
  var extras = 1200 * 4.5 / 12 + 0.05 * baseRent;            // 450 + 55
  close(r.fixedBreakdown[0].monthly, 1100, 'base rent');
  close(r.fixedBreakdown[1].monthly, extras, 'occupancy');
  close(r.fixedMonthly, 1100 + extras + 11000, 'fixed');
});

/* ---------- (b) turnover rent ---------- */
test('(b) TOR on: turnover rent exceeds base rent at break-even and pushes it later', function () {
  // fixed 12100; without TOR: ceil(12100/14) = 865
  // with 15% TOR: profit = 14C - 12100 - max(0, 3C - 1000) = 11C - 11100  ->  ceil(1009.09) = 1010
  var noTor = mk({ payroll: 10100 });
  var tor = mk({ payroll: 10100, torOn: true, torPct: 15 });
  assert.strictEqual(BEP.compute(noTor).breakEven.coversPerMonth, Math.ceil(12100 / 14));
  var r = BEP.compute(tor);
  assert.strictEqual(r.breakEven.coversPerMonth, Math.ceil((12100 - 1000) / (14 - 3)));
  assert.strictEqual(r.breakEven.coversPerMonth, 1010);

  var turnoverRent = 0.15 * r.breakEven.netRevenue;          // 3030
  assert.ok(turnoverRent > 1000, 'turnover rent must exceed base rent at break-even');
  var row = BEP.profitAt(tor, 1010 / 30);
  close(row.fixedCosts, 12100 + (3030 - 1000), 'fixed costs include TOR top-up');
  close(r.fixedMonthly, 12100, 'fixedMonthly is base fixed, excludes top-up');
  close(r.contributionMarginPct, 70, 'contribution margin excludes TOR');
  assertIsFirstNonNegative(tor, 'TOR');
});

test('(b) TOR on but below base rent: no top-up', function () {
  var row = BEP.profitAt(mk({ torOn: true, torPct: 15 }), 10);   // net 6000, 15% = 900 < 1000
  close(row.fixedCosts, 12000, 'no top-up while turnover rent < base rent');
});

/* ---------- (c) step-ups ---------- */
test('(c) step-up pushes break-even later', function () {
  // ceiling 50/day -> 50% threshold is > 25/day i.e. > 750 covers/month; 75% is > 1125
  var base = mk({ maxDailyCovers: 50 });
  var stepped = mk({ maxDailyCovers: 50, stepUp50Pct: 10 });
  assert.strictEqual(BEP.compute(base).breakEven.coversPerMonth, 858);
  // 858 is above 750, so fixed becomes 13200: ceil(13200/14) = 943
  var r = BEP.compute(stepped);
  assert.strictEqual(r.breakEven.coversPerMonth, Math.ceil(12000 * 1.10 / 14));
  assert.strictEqual(r.breakEven.coversPerMonth, 943);
  assertIsFirstNonNegative(stepped, 'step-up');
  close(r.fixedMonthly, 12000, 'fixedMonthly stays base fixed');
});

test('(c) step-ups are cumulative and strictly "exceeds"', function () {
  var inp = mk({ maxDailyCovers: 50, stepUp50Pct: 10, stepUp75Pct: 5 });
  close(BEP.profitAt(inp, 25).fixedCosts, 12000, 'exactly 50% -> no step');
  close(BEP.profitAt(inp, 25.1).fixedCosts, 13200, 'above 50%');
  close(BEP.profitAt(inp, 37.5).fixedCosts, 13200, 'exactly 75% -> first step only');
  close(BEP.profitAt(inp, 40).fixedCosts, 13800, 'above 75% -> both, each on BASE fixed');
});

test('(c) profit is not monotonic: break-even below the step, loss again just above it', function () {
  // fixed 10300 -> ceil(10300/14) = 736 (< 750). Above 750 fixed is 11330, so 751 covers loses money.
  var inp = mk({ maxDailyCovers: 50, payroll: 8300, stepUp50Pct: 10 });
  var r = BEP.compute(inp);
  assert.strictEqual(r.breakEven.coversPerMonth, 736);
  assert.ok(profitAtMonthly(inp, 750) > 0);
  assert.ok(profitAtMonthly(inp, 751) < 0, 'loss-making again just past the step-up');
});

/* ---------- (d) corporate tax ---------- */
test('(d) corporate tax threshold on projection rows', function () {
  var inp = mk({ corpTaxPct: 25, corpTaxThreshold: 50000 });
  var r = BEP.compute(inp);
  // row 20: 100/day -> 3000 covers -> 30000/month -> 360000/yr; taxed on 310000
  var top = r.projection[20];
  close(top.profitPreTax, 30000, 'pre-tax');
  close(top.tax, 0.25 * (360000 - 50000) / 12, 'tax above threshold');
  close(top.profitAfterTax, 30000 - 0.25 * 310000 / 12, 'after tax');
  // row 8: 40/day -> 1200 covers -> 4800/month -> 57600/yr; taxed on 7600
  close(r.projection[8].tax, 0.25 * 7600 / 12, 'just above threshold');
  // row 7: 35/day -> 1050 covers -> 2700/month -> 32400/yr < 50000 -> untaxed
  var below = r.projection[7];
  close(below.profitPreTax, 2700, 'profitable but under threshold');
  assert.strictEqual(below.tax, 0);
  close(below.profitAfterTax, below.profitPreTax, 'after tax = pre tax under threshold');
  // loss-making row: no tax, no negative tax
  assert.ok(r.projection[2].profitPreTax < 0);
  assert.strictEqual(r.projection[2].tax, 0);
  // tax never changes the break-even
  assert.strictEqual(r.breakEven.coversPerMonth, 858);
});

/* ---------- (e) validation ---------- */
function expectError(inputs, pattern, label) {
  var r;
  assert.doesNotThrow(function () { r = BEP.compute(inputs); }, label);
  assert.strictEqual(r.ok, false, label + ': ok must be false');
  assert.ok(r.errors.length >= 1, label + ': has errors');
  assert.ok(r.errors.some(function (e) { return typeof e === 'string' && pattern.test(e); }),
    label + ': expected error matching ' + pattern + ', got ' + JSON.stringify(r.errors));
  return r;
}

test('(e) sales mix must sum to 100 within 0.5', function () {
  expectError(mk({ mixDineIn: 90 }), /mix/i, 'mix 90');
  expectError(mk({ mixDineIn: 100, mixAggregator: 0.6 }), /mix/i, 'mix 100.6');
  expectError(mk({ mixDineIn: 99.4 }), /mix/i, 'mix 99.4');
  assert.strictEqual(BEP.compute(mk({ mixDineIn: 99.6 })).ok, true, '99.6 is within tolerance');
  assert.strictEqual(BEP.compute(mk({ mixDineIn: 100, mixAggregator: 0.5 })).ok, true, '100.5 is within tolerance');
  var r = expectError(mk({ mixDineIn: 50 }), /mix/i, 'mix 50');
  assert.strictEqual(r.breakEven, null, 'no partial numbers on error');
});

test('(e) grossSpend <= 0', function () {
  expectError(mk({ grossSpend: 0 }), /spend/i, 'spend 0');
  expectError(mk({ grossSpend: -5 }), /spend/i, 'spend negative');
  expectError(mk({ grossSpend: NaN }), /spend/i, 'spend NaN');
});

test('(e) daysOpen <= 0', function () {
  expectError(mk({ daysOpen: 0 }), /days open/i, 'days 0');
  expectError(mk({ daysOpen: undefined }), /days open/i, 'days missing');
});

test('(e) maxDailyCovers <= 0', function () {
  expectError(mk({ maxDailyCovers: 0 }), /maximum daily covers/i, 'max 0');
  expectError(mk({ maxDailyCovers: -10 }), /maximum daily covers/i, 'max negative');
});

test('(e) variable costs >= 100% of net revenue', function () {
  expectError(mk({ foodCostPct: 100 }), /variable costs/i, 'food 100%');
  expectError(mk({ foodCostPct: 60, mgmtFeePct: 45 }), /variable costs/i, 'food+mgmt 105%');
  assert.strictEqual(BEP.compute(mk({ foodCostPct: 99 })).ok, true, '99% is allowed');
});

test('(e) several problems are all reported; empty / junk input never throws', function () {
  var r = BEP.compute(mk({ mixDineIn: 10, grossSpend: 0, daysOpen: 0, maxDailyCovers: 0 }));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.errors.length, 4);
  [undefined, null, {}, 'junk', 42, []].forEach(function (junk) {
    var out;
    assert.doesNotThrow(function () { out = BEP.compute(junk); });
    assert.strictEqual(out.ok, false);
    assert.ok(out.errors.length > 0);
    assert.doesNotThrow(function () { BEP.profitAt(junk, 10); BEP.profitAt(junk); });
  });
});

test('missing / NaN / negative numeric inputs are treated as 0', function () {
  var messy = mk({ utilities: NaN, payrollExtras: -500, marketing: undefined, retainer: null,
    cardFeePct: 'abc', stepUp50Pct: -10, vatRate: Infinity });
  delete messy.insurance;
  var cleanEq = mk({ utilities: 0, vatRate: 0 });
  var a = BEP.compute(messy);
  var b = BEP.compute(cleanEq);
  assert.strictEqual(a.ok, true);
  assert.strictEqual(a.breakEven.coversPerMonth, b.breakEven.coversPerMonth);
  close(a.fixedMonthly, 11000, 'fixed with NaN utilities');
  close(BEP.profitAt(SIMPLE, -5).coversPerMonth, 0, 'negative dailyCovers -> 0');
});

/* ---------- unreachable / ceiling ---------- */
test('break-even beyond 10x ceiling: ok but reachable=false', function () {
  // ceiling 300 covers/month, scan limit 3000; needs ceil(1,000,000/14) covers
  var r = BEP.compute(mk({ maxDailyCovers: 10, payroll: 1000000 }));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.breakEven.reachable, false);
  assert.strictEqual(r.breakEven.withinCeiling, false);
  assert.strictEqual(r.breakEven.coversPerMonth, null);
  assert.strictEqual(r.marginOfSafetyPct, null);
  r.scenarios.forEach(function (s) {
    assert.strictEqual(s.reachable, false);
    assert.strictEqual(s.deltaCoversPerDay, null);
  });
});

test('break-even above ceiling but inside 10x: reachable, withinCeiling=false, negative margin of safety', function () {
  var r = BEP.compute(mk({ maxDailyCovers: 20 }));           // ceiling 600, BE 858
  assert.strictEqual(r.breakEven.reachable, true);
  assert.strictEqual(r.breakEven.coversPerMonth, 858);
  assert.strictEqual(r.breakEven.withinCeiling, false);
  close(r.marginOfSafetyPct, (600 - 858) / 600 * 100, 'negative margin of safety');
});

/* ---------- (f) break-even is the first non-negative month ---------- */
test('(f) profit at break-even >= 0 and one cover fewer < 0, across configurations', function () {
  assertIsFirstNonNegative(SIMPLE, 'simple');
  assertIsFirstNonNegative(FULL, 'full');
  assertIsFirstNonNegative(Object.assign({}, FULL, { torOn: false }), 'full no TOR');
  assertIsFirstNonNegative(Object.assign({}, FULL, { stepUp50Pct: 0, stepUp75Pct: 0 }), 'full no step');
  assertIsFirstNonNegative(Object.assign({}, FULL, { payroll: 60000, staffAccommodation: 0 }), 'full low payroll');
  assertIsFirstNonNegative(mk({ daysOpen: 26, grossSpend: 17.35, vatRate: 20, discountPct: 3.5, cardFeePct: 1.6 }), 'odd numbers');
});

/* ---------- large-range method agrees with the plain scan ---------- */
test('segmented search (used above 200k covers) matches a brute-force scan', function () {
  function brute(inputs) {
    var limit = Math.ceil(10 * inputs.maxDailyCovers * inputs.daysOpen);
    for (var c = 1; c <= limit; c++) {
      if (profitAtMonthly(inputs, c) >= 0) { return c; }
    }
    return null;
  }
  var cases = [
    SIMPLE, FULL,
    mk({ payroll: 10100, torOn: true, torPct: 15 }),
    mk({ maxDailyCovers: 50, stepUp50Pct: 10 }),
    mk({ maxDailyCovers: 50, payroll: 8300, stepUp50Pct: 10 }),          // BE below the step
    mk({ maxDailyCovers: 50, stepUp50Pct: 10, stepUp75Pct: 30, torOn: true, torPct: 8 }),
    mk({ maxDailyCovers: 10, payroll: 1000000 }),                         // unreachable
    Object.assign({}, FULL, { payroll: 400000 })
  ];
  cases.forEach(function (inp, i) {
    assert.strictEqual(BEP._breakEvenSegmented(inp), brute(inp), 'case ' + i);
  });

  // genuinely large range: ceiling 30,000/day * 30.42 -> scan limit ~9.1M covers
  var big = mk({ daysOpen: 30.42, maxDailyCovers: 30000, payroll: 9000000, stepUp50Pct: 10, stepUp75Pct: 10,
    torOn: true, torPct: 5 });
  var t0 = Date.now();
  var r = BEP.compute(big);
  var ms = Date.now() - t0;
  assert.strictEqual(r.breakEven.coversPerMonth, brute(big));
  assertIsFirstNonNegative(big, 'big');
  assert.ok(ms < 500, 'large-range compute should be fast, took ' + ms + 'ms');
});

/* ---------- scenarios ---------- */
test('scenarios: exactly the seven, each equals a re-run with one input changed', function () {
  var base = BEP.compute(FULL);
  assert.deepStrictEqual(base.scenarios.map(function (s) { return s.key; }),
    ['spendDown10', 'spendUp10', 'foodUp3pts', 'rentUp10', 'payrollUp10', 'aggregatorMixUp10pts', 'discountUp5pts']);
  var changed = {
    spendDown10: { grossSpend: FULL.grossSpend * 0.9 },
    spendUp10: { grossSpend: FULL.grossSpend * 1.1 },
    foodUp3pts: { foodCostPct: FULL.foodCostPct + 3 },
    rentUp10: { rentIndoor: FULL.rentIndoor * 1.1, rentOutdoor: FULL.rentOutdoor * 1.1 },
    payrollUp10: { payroll: FULL.payroll * 1.1, payrollExtras: FULL.payrollExtras * 1.1 },
    aggregatorMixUp10pts: { mixAggregator: FULL.mixAggregator + 10, mixDineIn: FULL.mixDineIn - 10 },
    discountUp5pts: { discountPct: FULL.discountPct + 5 }
  };
  base.scenarios.forEach(function (s) {
    var rerun = BEP.compute(Object.assign({}, FULL, changed[s.key])).breakEven;
    assert.strictEqual(typeof s.label, 'string');
    assert.strictEqual(s.reachable, true, s.key);
    close(s.breakEvenCoversPerDay, rerun.coversPerDay, s.key + ' covers/day');
    close(s.breakEvenNetRevenue, rerun.netRevenue, s.key + ' net revenue');
    close(s.deltaCoversPerDay, rerun.coversPerDay - base.breakEven.coversPerDay, s.key + ' delta');
  });
  var by = {};
  base.scenarios.forEach(function (s) { by[s.key] = s; });
  assert.ok(by.spendUp10.deltaCoversPerDay < 0, 'higher spend -> fewer covers needed');
  ['spendDown10', 'foodUp3pts', 'rentUp10', 'payrollUp10', 'aggregatorMixUp10pts', 'discountUp5pts']
    .forEach(function (k) { assert.ok(by[k].deltaCoversPerDay > 0, k + ' should need more covers'); });
});

test('scenarios: hand-checked numbers on the simple case', function () {
  var by = {};
  BEP.compute(SIMPLE).scenarios.forEach(function (s) { by[s.key] = s; });
  // spend down 10%: net 18, contribution 12.6 -> ceil(952.38) = 953
  close(by.spendDown10.breakEvenCoversPerDay, 953 / 30, 'spendDown10');
  close(by.spendDown10.deltaCoversPerDay, (953 - 858) / 30, 'spendDown10 delta');
  // food 33%: contribution 13.4 -> ceil(895.52) = 896
  close(by.foodUp3pts.breakEvenCoversPerDay, 896 / 30, 'foodUp3pts');
  // rent +10%: fixed 12100 -> 865 ; payroll +10%: fixed 13000 -> ceil(928.57) = 929
  close(by.rentUp10.breakEvenCoversPerDay, 865 / 30, 'rentUp10');
  close(by.payrollUp10.breakEvenCoversPerDay, 929 / 30, 'payrollUp10');
  // no aggregator commission in this case, so shifting mix changes nothing
  close(by.aggregatorMixUp10pts.deltaCoversPerDay, 0, 'aggregator mix');
  // discount 5%: net 19, contribution 13.3 -> ceil(902.26) = 903
  close(by.discountUp5pts.breakEvenCoversPerDay, 903 / 30, 'discountUp5pts');
});

test('scenario that makes break-even impossible is reported unreachable, base stays ok', function () {
  var r = BEP.compute(mk({ foodCostPct: 98 }));              // +3 pts -> 101% variable
  assert.strictEqual(r.ok, true);
  var s = r.scenarios.filter(function (x) { return x.key === 'foodUp3pts'; })[0];
  assert.strictEqual(s.reachable, false);
  assert.strictEqual(s.breakEvenCoversPerDay, null);
  assert.strictEqual(s.deltaCoversPerDay, null);
});

test('aggregator mix scenario never drives dine-in negative', function () {
  var r = BEP.compute(mk({ mixDineIn: 4, mixAggregator: 96, aggCommissionPct: 20 }));
  var s = r.scenarios.filter(function (x) { return x.key === 'aggregatorMixUp10pts'; })[0];
  assert.strictEqual(s.reachable, true);                     // mix still sums to 100 (0 / 100)
  assert.ok(s.deltaCoversPerDay >= 0);
});

/* ---------- loading ---------- */
test('browser <script> load defines global BEP without module/require/DOM', function () {
  var src = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
  var sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);                             // no module, no window, no document
  assert.strictEqual(typeof sandbox.BEP.compute, 'function');
  assert.strictEqual(typeof sandbox.BEP.profitAt, 'function');
  assert.strictEqual(sandbox.BEP.compute(SIMPLE).breakEven.coversPerMonth, 858);
  assert.ok(!/\b(document|window)\b|\bimport\s|\bexport\s|=>|\?\?|\?\./.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')),
    'no DOM access, ES modules or post-ES2017 syntax');
  assert.strictEqual(require('./engine.js'), BEP);
});

test('compute does not mutate its input', function () {
  var before = JSON.stringify(FULL);
  BEP.compute(FULL);
  BEP.profitAt(FULL, 100);
  assert.strictEqual(JSON.stringify(FULL), before);
});

console.log('\n' + passed + ' tests passed');
