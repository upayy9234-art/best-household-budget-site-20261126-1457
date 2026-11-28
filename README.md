# best-household-budget-site-20261126-1457

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/upayy9234-art/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/upayy9234-art/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Larder Ledger is a household budget planner that runs entirely in the browser from static files: monthly income, needs / wants / savings categories with planned and actual amounts, a 50/30/20 comparison you can retarget, an emergency-fund plan, savings goals with finish dates, and what-if scenarios (trim wants, add savings, change income) with every formula shown. It starts from a clearly labelled fictional example household; replace the figures with your own and they stay in your browser's local storage.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. To produce the competition output exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `app/` — the site: `index.html`, `style.css`, and small ES modules (`budget.js` holds the pure calculations, `charts.js` the SVG charts, `views.js` the pages, `data.js` the example household, `main.js` the wiring).
- `main.ts` — copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
- `tests/budget.test.mjs` — checks the money maths (totals, leftover, percentages, scenarios, goal dates) with plain `node tests/budget.test.mjs`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
