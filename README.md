# Break-Even Builder

Works out how many covers a day a restaurant needs before it stops losing money.

Live: https://break-even-builder.vercel.app

You put in rent, payroll, menu price and delivery mix over seven short steps. It gives you break-even covers per day, the sales that go with that, your contribution margin and monthly fixed costs. There's a profit chart too, and a table showing what happens if spend drops 10% or rent goes up.

There are example numbers for a London site (£) and a Dubai site (AED). They're rough. I checked VAT and corporation tax against official sources, but rent, commission and most of the admin lines are estimates, so type over them with your own.

It's a static page. No build step, no dependencies, and nothing you type leaves your browser.

## Files

- `index.html` is the page, styles and form logic
- `engine.js` does the maths (`BEP.compute(inputs)`) and doesn't touch the DOM
- `defaults.js` holds the example figures and hints for each region
- `engine.test.js` runs with `node engine.test.js`

## How the maths works

Net revenue per cover is spend including VAT, less the average discount, with VAT taken off.

Variable costs come off each sale: food, delivery app commission (only on the app share of sales), card fees (only on non-cash takings), packaging, smallwares, maintenance, and a local authority fee if you switch it on.

Rent is base rent. If your lease has turnover rent, you pay whichever is higher.

Fixed costs can step up once you pass 50% and 75% of your daily ceiling, because busy restaurants need more staff. That's optional.

Break-even is the smallest whole number of covers a month where profit before tax reaches zero. The engine scans for it rather than using the textbook formula, because turnover rent and the step-ups bend the line.

## Caveats

UK corporation tax is modelled as one flat rate, so the 19% to 25% taper isn't there and after-tax profit reads a bit low. Business rates don't have their own field; put them in "any other fixed cost".

None of this is financial advice.
