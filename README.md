# Break-Even Builder

Free restaurant break-even calculator. Seven-step form, UK (£) and UAE (AED) presets, results on screen: break-even covers per day, break-even sales, contribution margin, fixed costs, a profit chart and seven what-if scenarios.

Static site, no build step, no dependencies, nothing sent to a server.

- `index.html` — page, styles and UI script
- `engine.js` — calculation (`BEP.compute(inputs)`), no DOM
- `defaults.js` — example figures and hints per region (`BEP_PRESETS`)
- `engine.test.js` — `node engine.test.js`

## Model

- Net revenue per cover = spend incl. VAT × (1 − discount) ÷ (1 + VAT)
- Variable costs: food, aggregator commission (on aggregator share), card fees (on non-cash, VAT-inclusive takings), local authority fee, packaging, smallwares, maintenance, amenities, management fee
- Rent: base rent, or the higher of base rent and turnover rent when the lease has one
- Fixed costs step up past 50% and 75% of the daily covers ceiling (optional)
- Break-even = smallest whole number of covers a month where profit before tax ≥ 0

Example figures are illustrative estimates, not benchmarks or financial advice.
