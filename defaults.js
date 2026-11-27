/*
 * Restaurant break-even calculator — regional example presets.
 *
 * Illustrative figures for a ~1,800 sq ft casual-dining site with a ceiling of
 * ~120 covers/day. They are starting points to overwrite, not advice.
 * Statutory rates were checked in November 2026; hints are typical ranges only.
 */
var BEP_PRESETS = {
  uk: {
    label: "UK — London casual dining",
    currency: "GBP",
    symbol: "£",
    locale: "en-GB",
    inputs: {
      // Concept
      name: "",
      currency: "GBP",
      daysOpen: 30.42,
      maxDailyCovers: 120,
      grossSpend: 42,
      vatRate: 20,

      // Sales mix (sums to 100)
      mixDineIn: 68,
      mixAggregator: 17,
      mixDirect: 5,
      mixTakeaway: 10,

      // Food & delivery costs
      foodCostPct: 30,
      aggCommissionPct: 30,
      cardFeePct: 1.6,
      cashSharePct: 5,
      discountPct: 3,

      // Fees & other variable costs
      localFeeOn: false,
      localFeePct: 0,
      corpTaxPct: 25,
      corpTaxThreshold: 0,
      packagingPct: 1.5,
      smallwaresPct: 0.8,
      maintenancePct: 1.5,
      amenitiesPct: 0.5,
      mgmtFeePct: 0,

      // Site & rent
      areaIndoor: 1800,
      areaOutdoor: 150,
      rentIndoor: 65,
      rentOutdoor: 25,
      serviceCharge: 8,
      chilledWater: 0,
      marketingContribPct: 0,
      torOn: false,
      torPct: 8,

      // Core monthly costs
      payroll: 24000,
      payrollExtras: 3200,
      utilities: 2800,
      marketing: 1200,
      retainer: 0,

      // Admin & compliance (monthly)
      tradeLicence: 0,
      foodSafety: 80,
      liquorLicence: 35,
      insurance: 350,
      accounting: 450,
      legal: 100,
      banking: 60,
      pos: 220,
      internet: 80,
      music: 120,
      security: 90,
      pestControl: 90,
      waste: 350,
      amc: 250,
      depreciation: 2000,
      staffAccommodation: 0,
      otherBuffer: 500,
      otherFixed: 2200,

      // Advanced
      stepUp50Pct: 4,
      stepUp75Pct: 4
    },
    hints: {
      daysOpen: "30.42 = open every day; about 26 if closed one day a week",
      maxDailyCovers: "Roughly seats × turns per day on a full day",
      grossSpend: "London casual dining often £30–50 a head inc. VAT",
      vatRate: "UK standard rate 20% on dine-in and hot takeaway",
      mixDineIn: "Casual dining often 60–80% dine-in",
      mixAggregator: "Often 10–25% for delivery-friendly menus",
      mixDirect: "Own-site orders are usually a small share, 2–8%",
      mixTakeaway: "Collection often 5–15% of sales",
      foodCostPct: "UK norm roughly 28–32% of net sales",
      aggCommissionPct: "Platform-delivered orders typically 25–35%",
      cardFeePct: "Typically 1.2–1.8% blended for small UK merchants",
      cashSharePct: "Cash is now often under 10% of takings in London",
      discountPct: "Offers and comps commonly average 2–6% of menu price",
      localFeePct: "Not applicable in the UK — leave switched off",
      corpTaxPct: "19% up to £50k profit, 25% above £250k, tapered between",
      corpTaxThreshold: "UK has no tax-free profit band — normally 0",
      packagingPct: "Often 1–3%, rising with delivery share",
      smallwaresPct: "Crockery, glass, linen: typically 0.5–1%",
      maintenancePct: "Repairs commonly 1–2% of net sales",
      amenitiesPct: "Guest supplies usually under 1%",
      mgmtFeePct: "0 if owner-run; franchise fees often 4–6%",
      rentIndoor: "Varies widely: about £40–120 per sq ft per year",
      rentOutdoor: "Pavement licence or terrace; often low or nil",
      serviceCharge: "Managed estates often £5–12 per sq ft per year",
      chilledWater: "Rarely charged separately in the UK — usually 0",
      marketingContribPct: "Mostly shopping-centre leases; 0 on high streets",
      torPct: "Where used, turnover rents often 8–12% of net sales",
      payroll: "Total labour typically 28–35% of net sales",
      payrollExtras: "Employer NI and pension, roughly 12–15% of wages",
      utilities: "Energy and water commonly 3–5% of net sales",
      marketing: "Often 1–3% of net sales",
      liquorLicence: "Premises licence annual fee spread monthly",
      insurance: "Typically £3k–6k a year for a site this size",
      music: "PRS/PPL licence, usually £1k–2k a year",
      depreciation: "Fit-out cost spread over roughly 5–10 years",
      otherBuffer: "Contingency for the items nobody budgets for",
      otherFixed: "Put business rates here — often 3–5% of sales",
      stepUp50Pct: "Extra staffing once past half capacity, often 3–6%",
      stepUp75Pct: "A further 3–6% is common for peak trading"
    }
  },

  uae: {
    label: "UAE — Dubai casual dining",
    currency: "AED",
    symbol: "AED ",
    locale: "en-AE",
    inputs: {
      // Concept
      name: "",
      currency: "AED",
      daysOpen: 30.42,
      maxDailyCovers: 120,
      grossSpend: 135,
      vatRate: 5,

      // Sales mix (sums to 100)
      mixDineIn: 55,
      mixAggregator: 30,
      mixDirect: 5,
      mixTakeaway: 10,

      // Food & delivery costs
      foodCostPct: 31,
      aggCommissionPct: 27,
      cardFeePct: 2.2,
      cashSharePct: 10,
      discountPct: 5,

      // Fees & other variable costs
      localFeeOn: true,
      localFeePct: 7,
      corpTaxPct: 9,
      corpTaxThreshold: 375000,
      packagingPct: 2,
      smallwaresPct: 1,
      maintenancePct: 1.5,
      amenitiesPct: 0.5,
      mgmtFeePct: 0,

      // Site & rent
      areaIndoor: 1800,
      areaOutdoor: 300,
      rentIndoor: 220,
      rentOutdoor: 100,
      serviceCharge: 30,
      chilledWater: 25,
      marketingContribPct: 3,
      torOn: true,
      torPct: 8,

      // Core monthly costs
      payroll: 48000,
      payrollExtras: 8000,
      utilities: 8000,
      marketing: 5000,
      retainer: 0,

      // Admin & compliance (monthly)
      tradeLicence: 1700,
      foodSafety: 500,
      liquorLicence: 0,
      insurance: 800,
      accounting: 2000,
      legal: 500,
      banking: 250,
      pos: 900,
      internet: 700,
      music: 250,
      security: 400,
      pestControl: 350,
      waste: 600,
      amc: 1200,
      depreciation: 7000,
      staffAccommodation: 9000,
      otherBuffer: 1500,
      otherFixed: 0,

      // Advanced
      stepUp50Pct: 4,
      stepUp75Pct: 4
    },
    hints: {
      daysOpen: "30.42 = open every day, the Dubai norm",
      maxDailyCovers: "Roughly seats × turns per day on a full day",
      grossSpend: "Dubai casual dining often AED 90–160 a head",
      vatRate: "UAE VAT is 5% on restaurant sales",
      mixDineIn: "Often 45–65%; delivery is a big share in Dubai",
      mixAggregator: "Commonly 25–40% of sales for casual concepts",
      mixDirect: "Own-channel orders usually a small share, 2–8%",
      mixTakeaway: "Collection often 5–15% of sales",
      foodCostPct: "Dubai norm roughly 28–35% of net sales",
      aggCommissionPct: "Roughly 15–30% depending on platform and deal",
      cardFeePct: "Typically about 1.8–2.8% in the UAE",
      cashSharePct: "Cash often 5–15% of takings",
      discountPct: "App promos push this up; 3–8% is common",
      localFeePct: "Dubai fee is 7%; 2026 relief announced — check status",
      corpTaxPct: "UAE corporate tax is 9% above the threshold",
      corpTaxThreshold: "First AED 375,000 of yearly profit is taxed at 0%",
      packagingPct: "Often 1.5–3%, rising with delivery share",
      smallwaresPct: "Crockery, glass, linen: typically 0.5–1%",
      maintenancePct: "Repairs commonly 1–2% of net sales",
      amenitiesPct: "Guest supplies usually under 1%",
      mgmtFeePct: "0 if owner-run; franchise fees often 5–7%",
      rentIndoor: "Community malls about AED 150–300; prime 350–600",
      rentOutdoor: "Terraces often charged at a fraction of indoor rent",
      serviceCharge: "Malls often AED 20–50 per sq ft per year",
      chilledWater: "District cooling often AED 15–40 per sq ft per year",
      marketingContribPct: "Mall marketing levy often 2–5% of base rent",
      torPct: "F&B turnover rent commonly about 6–10% of sales",
      payroll: "Wages typically 18–25% of net sales",
      payrollExtras: "Visas, medical cover, gratuity, flights: 10–20% extra",
      utilities: "DEWA and gas commonly 3–5% of net sales",
      marketing: "Often 2–4% of net sales",
      tradeLicence: "Licence renewals often AED 15k–30k a year",
      liquorLicence: "0 unless licensed; most mall sites are dry",
      insurance: "Typically AED 6k–15k a year",
      depreciation: "Fit-out cost spread over the lease, often 5 years",
      staffAccommodation: "Shared housing often AED 500–900 per head a month",
      otherBuffer: "Contingency for the items nobody budgets for",
      stepUp50Pct: "Extra staffing once past half capacity, often 3–6%",
      stepUp75Pct: "A further 3–6% is common for peak trading"
    }
  }
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = BEP_PRESETS;
}
