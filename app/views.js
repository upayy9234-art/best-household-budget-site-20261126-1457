// views.js — the six pages of Larder Ledger as HTML strings built from
// the budget state and the figures budget.js computes. Every control here
// is wired in main.js through data-kind / data-action attributes; nothing
// on these pages is decorative. Amounts are monthly US dollars.

import { BUCKETS, BUCKET_LABELS, topCategories } from './budget.js';
import { BUCKET_COLORS, donutChart, legendList, progressBar, shareBar } from './charts.js';
import { EXAMPLE_LABEL } from './data.js';
import { escapeHtml, fmtMoney, fmtMonths, fmtPct, fmtSignedMoney, finishDateLabel } from './format.js';

function exampleBanner(ctx) {
  if (!ctx.example) return '';
  return `<p class="banner" role="note"><strong>${escapeHtml(EXAMPLE_LABEL)}.</strong> Every figure below belongs to that fictional household until you change it in the Planner.</p>`;
}

function varianceText(actualShare, targetPct, income) {
  const targetShare = targetPct / 100;
  const diff = (actualShare - targetShare) * income;
  if (Math.abs(diff) < 0.5) return 'right on target';
  return diff > 0 ? `${fmtMoney(diff)} over the target` : `${fmtMoney(Math.abs(diff))} under the target`;
}

export function overviewView(state, calc, ctx) {
  const { income, totals, planned, left, shares, emergency } = calc;
  const donutParts = BUCKETS.map((bucket) => ({
    label: BUCKET_LABELS[bucket],
    value: totals[bucket].planned,
    color: BUCKET_COLORS[bucket],
    valueText: `${fmtMoney(totals[bucket].planned)} · ${fmtPct(planned > 0 ? totals[bucket].planned / planned : 0)}`,
  }));
  const leftCard = left >= 0
    ? `<p class="kpi-value">${fmtMoney(left)}</p><p class="kpi-note">not yet given a job — assign it in the Planner</p>`
    : `<p class="kpi-value kpi-bad">${fmtMoney(Math.abs(left))} over</p><p class="kpi-note">planned spending is more than income</p>`;
  const targetBars = BUCKETS.map((bucket) =>
    shareBar(
      `${BUCKET_LABELS[bucket]} — ${fmtPct(shares[bucket])} of income`,
      shares[bucket],
      state.targets[bucket] / 100,
      BUCKET_COLORS[bucket],
      `${fmtMoney(totals[bucket].planned)} · target ${state.targets[bucket]}% · ${varianceText(shares[bucket], state.targets[bucket], income)}`,
    ),
  ).join('');
  const topRows = topCategories(state, 5)
    .map(
      (category) =>
        `<li><span class="swatch" style="background:${BUCKET_COLORS[category.bucket]}"></span><span class="legend-label">${escapeHtml(category.label)}</span><span class="legend-value">${fmtMoney(category.planned)} · ${fmtPct(income > 0 ? category.planned / income : 0)}</span></li>`,
    )
    .join('');
  const actualDiff = calc.actual - planned;
  return `
  <section class="page" aria-labelledby="overview-title">
    <h2 id="overview-title">Overview</h2>
    ${exampleBanner(ctx)}
    <div class="kpi-grid">
      <article class="card kpi"><h3>Monthly income</h3><p class="kpi-value">${fmtMoney(income)}</p><p class="kpi-note">from ${state.income.length} income line${state.income.length === 1 ? '' : 's'}</p></article>
      <article class="card kpi"><h3>Planned spending</h3><p class="kpi-value">${fmtMoney(planned)}</p><p class="kpi-note">needs, wants and savings together</p></article>
      <article class="card kpi"><h3>Left to assign</h3>${leftCard}</article>
      <article class="card kpi"><h3>Savings rate</h3><p class="kpi-value">${fmtPct(calc.rate)}</p><p class="kpi-note">${fmtMoney(totals.savings.planned)} a month into savings &amp; extra payoff</p></article>
    </div>
    <div class="two-col">
      <article class="card">
        <h3>Where the money goes</h3>
        <div class="donut-wrap">${donutChart(donutParts, fmtMoney(planned), 'planned a month')}${legendList(donutParts)}</div>
        <p class="fine">Shares are of planned spending. <a href="#/planner">Open the Planner</a> to change any figure.</p>
      </article>
      <article class="card">
        <h3>Against your targets</h3>
        ${targetBars}
        <p class="fine">The tick on each bar is your target share of income. The starting targets are 50% needs, 30% wants, 20% savings — a rule of thumb explained in the <a href="#/guide">Guide</a>, and retargeted in the <a href="#/planner">Planner</a>.</p>
      </article>
    </div>
    <div class="two-col">
      <article class="card">
        <h3>Emergency fund</h3>
        ${progressBar(emergency.progress, BUCKET_COLORS.savings, `Emergency fund ${fmtPct(emergency.progress)} funded`)}
        <p><strong>${fmtMoney(emergency.saved)}</strong> saved of a <strong>${fmtMoney(emergency.target)}</strong> target (${emergency.months} months of needs at ${fmtMoney(emergency.essentials)} a month).</p>
        <p class="fine">At ${fmtMoney(emergency.monthly)} a month it is full in ${fmtMonths(emergency.monthsToGoal)} (${finishDateLabel(emergency.monthsToGoal)}). <a href="#/goals">Adjust the plan</a>.</p>
      </article>
      <article class="card">
        <h3>Biggest categories</h3>
        <ul class="legend">${topRows}</ul>
        <p class="fine">Planned amounts, largest first, with each share of income.</p>
      </article>
    </div>
    <article class="card">
      <h3>This month so far</h3>
      <p>Actual spending entered so far is <strong>${fmtMoney(calc.actual)}</strong> against <strong>${fmtMoney(planned)}</strong> planned — ${actualDiff === 0 ? 'exactly on plan' : actualDiff > 0 ? `${fmtMoney(actualDiff)} over plan` : `${fmtMoney(Math.abs(actualDiff))} under plan`}. Actuals live beside each category in the <a href="#/planner">Planner</a>; try a <a href="#/scenarios">scenario</a> to see what a change would do.</p>
    </article>
  </section>`;
}

function incomeRows(state) {
  return state.income
    .map(
      (line) => `<tr>
        <td><input type="text" value="${escapeHtml(line.label)}" data-kind="income-label" data-id="${line.id}" aria-label="Income name"></td>
        <td class="num"><input type="number" min="0" step="1" value="${line.amount}" data-kind="income-amount" data-id="${line.id}" aria-label="Monthly amount for ${escapeHtml(line.label)}"></td>
        <td><button type="button" class="quiet" data-action="remove-income" data-id="${line.id}" aria-label="Remove ${escapeHtml(line.label)}">Remove</button></td>
      </tr>`,
    )
    .join('');
}

function categoryRows(state, bucket, income) {
  return state.categories
    .filter((category) => category.bucket === bucket)
    .map((category) => {
      const diff = category.actual - category.planned;
      const diffClass = diff > 0 ? 'over' : diff < 0 ? 'under' : '';
      const diffText = diff === 0 ? 'on plan' : `${fmtSignedMoney(diff)} vs plan`;
      const bucketOptions = BUCKETS.map(
        (option) => `<option value="${option}"${option === bucket ? ' selected' : ''}>${BUCKET_LABELS[option]}</option>`,
      ).join('');
      return `<tr>
        <td><input type="text" value="${escapeHtml(category.label)}" data-kind="cat-label" data-id="${category.id}" aria-label="Category name"></td>
        <td class="num"><input type="number" min="0" step="1" value="${category.planned}" data-kind="cat-planned" data-id="${category.id}" aria-label="Planned monthly amount for ${escapeHtml(category.label)}"></td>
        <td class="num"><input type="number" min="0" step="1" value="${category.actual}" data-kind="cat-actual" data-id="${category.id}" aria-label="Actual amount so far for ${escapeHtml(category.label)}"></td>
        <td class="num">${fmtPct(income > 0 ? category.planned / income : 0)}</td>
        <td class="num ${diffClass}">${diffText}</td>
        <td><select data-kind="cat-bucket" data-id="${category.id}" aria-label="Move ${escapeHtml(category.label)} to another group">${bucketOptions}</select></td>
        <td><button type="button" class="quiet" data-action="remove-category" data-id="${category.id}" aria-label="Remove ${escapeHtml(category.label)}">Remove</button></td>
      </tr>`;
    })
    .join('');
}

export function plannerView(state, calc, ctx) {
  const { income, totals, planned, actual, left } = calc;
  const targetSum = state.targets.needs + state.targets.wants + state.targets.savings;
  const targetNote = targetSum === 100
    ? 'Targets add up to 100% of income.'
    : `Targets add up to ${targetSum}% — they should total 100% so every dollar of income has a target.`;
  const bucketSections = BUCKETS.map(
    (bucket) => `<article class="card">
      <h3><span class="swatch" style="background:${BUCKET_COLORS[bucket]}"></span>${BUCKET_LABELS[bucket]}</h3>
      <p class="fine">Planned <strong>${fmtMoney(totals[bucket].planned)}</strong> (${fmtPct(income > 0 ? totals[bucket].planned / income : 0)} of income) · actual so far <strong>${fmtMoney(totals[bucket].actual)}</strong></p>
      <div class="table-wrap"><table class="budget-table">
        <thead><tr><th>Category</th><th class="num">Planned / mo</th><th class="num">Actual so far</th><th class="num">Share</th><th class="num">Actual vs plan</th><th>Group</th><th></th></tr></thead>
        <tbody>${categoryRows(state, bucket, income)}</tbody>
      </table></div>
      <button type="button" data-action="add-category" data-bucket="${bucket}">Add a ${BUCKET_LABELS[bucket].toLowerCase()} category</button>
    </article>`,
  ).join('');
  return `
  <section class="page" aria-labelledby="planner-title">
    <h2 id="planner-title">Planner</h2>
    ${exampleBanner(ctx)}
    <p class="lede">Type your own monthly figures over the example. Totals, shares and the amount left to assign update as you type, and everything is kept in this browser only.</p>
    <div class="summary-strip" aria-live="polite">
      <span>Income <strong>${fmtMoney(income)}</strong></span>
      <span>Planned <strong>${fmtMoney(planned)}</strong></span>
      <span>Actual so far <strong>${fmtMoney(actual)}</strong></span>
      <span>Left to assign <strong class="${left < 0 ? 'over' : ''}">${fmtMoney(left)}</strong></span>
      <span>Savings rate <strong>${fmtPct(calc.rate)}</strong></span>
    </div>
    <article class="card">
      <h3>Monthly income</h3>
      <div class="table-wrap"><table class="budget-table">
        <thead><tr><th>Source</th><th class="num">Amount / mo</th><th></th></tr></thead>
        <tbody>${incomeRows(state)}</tbody>
        <tfoot><tr><th>Total income</th><th class="num">${fmtMoney(income)}</th><th></th></tr></tfoot>
      </table></div>
      <button type="button" data-action="add-income">Add an income line</button>
    </article>
    <article class="card">
      <h3>Allocation targets</h3>
      <p class="fine">What share of income each group should take. The 50/30/20 split is a starting rule of thumb, not a rule — set shares that fit your rent and your goals. ${targetNote}</p>
      <div class="target-grid">
        ${BUCKETS.map((bucket) => `<label class="field"><span><span class="swatch" style="background:${BUCKET_COLORS[bucket]}"></span>${BUCKET_LABELS[bucket]} target %</span><input type="number" min="0" max="100" step="1" value="${state.targets[bucket]}" data-kind="target" data-bucket="${bucket}"><span class="fine">= ${fmtMoney(calc.targets[bucket])} a month at this income</span></label>`).join('')}
      </div>
      <div class="button-row">
        <button type="button" data-action="preset-targets" data-preset="50,30,20">Use 50 / 30 / 20</button>
        <button type="button" data-action="preset-targets" data-preset="60,20,20">Use 60 / 20 / 20</button>
        <button type="button" data-action="preset-targets" data-preset="50,20,30">Use 50 / 20 / 30</button>
      </div>
    </article>
    ${bucketSections}
    <article class="card">
      <h3>Reading the totals</h3>
      <p>Left to assign is income minus all planned amounts (${fmtMoney(income)} − ${fmtMoney(planned)} = <strong>${fmtMoney(left)}</strong>). A positive figure is money with no job yet; a negative one means the plan spends more than the household earns. The savings rate is savings planned divided by income (${fmtMoney(totals.savings.planned)} ÷ ${fmtMoney(income)} = <strong>${fmtPct(calc.rate)}</strong>). The <a href="#/guide">Guide</a> shows every formula with these same numbers.</p>
    </article>
  </section>`;
}

export function goalsView(state, calc, ctx) {
  const { emergency } = calc;
  const monthOptions = [3, 6, 9, 12]
    .map((months) => `<option value="${months}"${months === emergency.months ? ' selected' : ''}>${months} months</option>`)
    .join('');
  const goalCards = state.goals
    .map((goal) => {
      const plan = calc.goalPlans[goal.id];
      return `<article class="card goal-card">
        <div class="goal-head">
          <input type="text" value="${escapeHtml(goal.label)}" data-kind="goal" data-id="${goal.id}" data-field="label" aria-label="Goal name">
          <button type="button" class="quiet" data-action="remove-goal" data-id="${goal.id}" aria-label="Remove ${escapeHtml(goal.label)}">Remove</button>
        </div>
        ${progressBar(plan.progress, BUCKET_COLORS.savings, `${goal.label} ${fmtPct(plan.progress)} funded`)}
        <p><strong>${fmtMoney(goal.saved)}</strong> of <strong>${fmtMoney(goal.target)}</strong> (${fmtPct(plan.progress)}), ${fmtMoney(plan.remaining)} to go.</p>
        <div class="field-grid">
          <label class="field"><span>Target $</span><input type="number" min="0" step="1" value="${goal.target}" data-kind="goal" data-id="${goal.id}" data-field="target"></label>
          <label class="field"><span>Saved so far $</span><input type="number" min="0" step="1" value="${goal.saved}" data-kind="goal" data-id="${goal.id}" data-field="saved"></label>
          <label class="field"><span>Monthly $</span><input type="number" min="0" step="1" value="${goal.monthly}" data-kind="goal" data-id="${goal.id}" data-field="monthly"></label>
        </div>
        <p class="fine">At ${fmtMoney(goal.monthly)} a month: ${fmtMonths(plan.monthsToGoal)} — ${finishDateLabel(plan.monthsToGoal)}. Months to a goal = (target − saved) ÷ monthly, rounded up.</p>
      </article>`;
    })
    .join('');
  return `
  <section class="page" aria-labelledby="goals-title">
    <h2 id="goals-title">Savings goals</h2>
    ${exampleBanner(ctx)}
    <article class="card">
      <h3>Emergency fund</h3>
      <p>The target is a chosen number of months of essential spending. Essentials here are your planned <strong>needs</strong> from the Planner, currently <strong>${fmtMoney(emergency.essentials)}</strong> a month, so the target moves when your needs do.</p>
      ${progressBar(emergency.progress, BUCKET_COLORS.savings, `Emergency fund ${fmtPct(emergency.progress)} funded`)}
      <p><strong>${fmtMoney(emergency.saved)}</strong> saved of <strong>${fmtMoney(emergency.target)}</strong> (${fmtPct(emergency.progress)}), ${fmtMoney(emergency.remaining)} to go.</p>
      <div class="field-grid">
        <label class="field"><span>Months of cover</span><select data-kind="emergency" data-field="months">${monthOptions}</select></label>
        <label class="field"><span>Saved so far $</span><input type="number" min="0" step="1" value="${emergency.saved}" data-kind="emergency" data-field="saved"></label>
        <label class="field"><span>Monthly contribution $</span><input type="number" min="0" step="1" value="${emergency.monthly}" data-kind="emergency" data-field="monthly"></label>
      </div>
      <p class="fine">Target = ${emergency.months} × ${fmtMoney(emergency.essentials)} = ${fmtMoney(emergency.target)}. At ${fmtMoney(emergency.monthly)} a month the fund is full in ${fmtMonths(emergency.monthsToGoal)} (${finishDateLabel(emergency.monthsToGoal)}). How many months of cover a household wants is its own call — three is a common starting point, more suits a single income or irregular work.</p>
    </article>
    <h3 class="section-title">Other goals</h3>
    <div class="goal-grid">${goalCards}</div>
    <button type="button" data-action="add-goal">Add a goal</button>
    <article class="card">
      <h3>Keeping the month honest</h3>
      <p>A goal only happens if its monthly amount is in the plan. Add each goal's monthly contribution as a savings category in the <a href="#/planner">Planner</a> (the example household does this with its holiday savings), so the left-to-assign figure stays true.</p>
    </article>
  </section>`;
}

export function scenariosView(state, calc, ctx) {
  const plan = calc.scenario;
  const scenario = state.scenario;
  const rows = [
    ['Monthly income', fmtMoney(plan.incomeBefore), fmtMoney(plan.incomeAfter), fmtSignedMoney(plan.incomeAfter - plan.incomeBefore)],
    ['Wants planned', fmtMoney(plan.wantsBefore), fmtMoney(plan.wantsAfter), fmtSignedMoney(plan.wantsAfter - plan.wantsBefore)],
    ['Savings planned', fmtMoney(plan.savingsBefore), fmtMoney(plan.savingsAfter), fmtSignedMoney(plan.savingsAfter - plan.savingsBefore)],
    ['Savings rate', fmtPct(plan.savingsRateBefore), fmtPct(plan.savingsRateAfter), `${plan.savingsRateAfter >= plan.savingsRateBefore ? '+' : ''}${((plan.savingsRateAfter - plan.savingsRateBefore) * 100).toFixed(1)} pts`],
    ['Left to assign', fmtMoney(plan.leftBefore), fmtMoney(plan.leftAfter), fmtSignedMoney(plan.leftAfter - plan.leftBefore)],
    ['Emergency fund full in', fmtMonths(plan.emergencyMonthsBefore), fmtMonths(plan.emergencyMonthsAfter), plan.emergencyMonthsBefore !== null && plan.emergencyMonthsAfter !== null ? `${plan.emergencyMonthsBefore - plan.emergencyMonthsAfter} months sooner` : '—'],
    ['Saved in a year', fmtMoney(plan.yearlySavingsBefore), fmtMoney(plan.yearlySavingsAfter), fmtSignedMoney(plan.yearlySavingsAfter - plan.yearlySavingsBefore)],
  ]
    .map((row) => `<tr><th>${row[0]}</th><td class="num">${row[1]}</td><td class="num"><strong>${row[2]}</strong></td><td class="num">${row[3]}</td></tr>`)
    .join('');
  return `
  <section class="page" aria-labelledby="scenarios-title">
    <h2 id="scenarios-title">What-if scenarios</h2>
    ${exampleBanner(ctx)}
    <p class="lede">Move the levers and watch the month change. Nothing here alters your Planner until you press “Apply this scenario”.</p>
    <article class="card">
      <h3>The levers</h3>
      <div class="field-grid">
        <label class="field"><span>Trim wants by %</span><input type="range" min="0" max="60" step="1" value="${scenario.trimWantsPct}" data-kind="scenario" data-field="trimWantsPct"><input type="number" min="0" max="100" step="1" value="${scenario.trimWantsPct}" data-kind="scenario" data-field="trimWantsPct" aria-label="Trim wants by percent"></label>
        <label class="field"><span>Move extra $/mo from wants to savings</span><input type="number" min="0" step="5" value="${scenario.extraSavings}" data-kind="scenario" data-field="extraSavings"></label>
        <label class="field"><span>Income change %</span><input type="number" min="-50" max="100" step="1" value="${scenario.incomePct}" data-kind="scenario" data-field="incomePct"></label>
      </div>
      <p class="fine">Trimming wants by ${scenario.trimWantsPct}% frees ${fmtMoney(plan.trimmed)} a month; the extra move adds ${fmtMoney(plan.extraMoved)}. Both go into savings, and the emergency fund's monthly contribution rises by the same total to ${fmtMoney(plan.emergencyMonthlyAfter)}. Needs are never touched by a scenario.</p>
    </article>
    <article class="card">
      <h3>Now against the scenario</h3>
      <div class="table-wrap"><table class="budget-table">
        <thead><tr><th>Figure</th><th class="num">Now</th><th class="num">Scenario</th><th class="num">Change</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="button-row">
        <button type="button" class="primary" data-action="apply-scenario">Apply this scenario to the Planner</button>
        ${ctx.canUndo ? '<button type="button" data-action="undo-apply">Undo the applied scenario</button>' : ''}
      </div>
      <p class="fine">Applying scales every wants category down by the trim, takes the extra amount off wants, adds the freed total to your first savings category, and scales income lines by the income change. Your actuals are left as they are.</p>
    </article>
  </section>`;
}

export function guideView(state, calc, ctx) {
  const { income, totals, planned, left, emergency } = calc;
  return `
  <section class="page" aria-labelledby="guide-title">
    <h2 id="guide-title">Guide: how the maths works</h2>
    ${exampleBanner(ctx)}
    <article class="card">
      <h3>The month in one line</h3>
      <p>Every figure on this site comes from the numbers in the Planner, with these formulas and no hidden steps:</p>
      <ul class="formula-list">
        <li><strong>Planned spending</strong> = needs + wants + savings planned = ${fmtMoney(totals.needs.planned)} + ${fmtMoney(totals.wants.planned)} + ${fmtMoney(totals.savings.planned)} = <strong>${fmtMoney(planned)}</strong>.</li>
        <li><strong>Left to assign</strong> = income − planned spending = ${fmtMoney(income)} − ${fmtMoney(planned)} = <strong>${fmtMoney(left)}</strong>. Positive means money still needs a job; negative means the plan overspends.</li>
        <li><strong>Savings rate</strong> = savings planned ÷ income = ${fmtMoney(totals.savings.planned)} ÷ ${fmtMoney(income)} = <strong>${fmtPct(calc.rate)}</strong>.</li>
        <li><strong>Bucket share</strong> = bucket planned ÷ income: needs ${fmtPct(calc.shares.needs)}, wants ${fmtPct(calc.shares.wants)}, savings ${fmtPct(calc.shares.savings)}.</li>
        <li><strong>Emergency target</strong> = months of cover × planned needs = ${emergency.months} × ${fmtMoney(emergency.essentials)} = <strong>${fmtMoney(emergency.target)}</strong>.</li>
        <li><strong>Months to a goal</strong> = (target − saved) ÷ monthly contribution, rounded up. Emergency fund: (${fmtMoney(emergency.target)} − ${fmtMoney(emergency.saved)}) ÷ ${fmtMoney(emergency.monthly)} = <strong>${fmtMonths(emergency.monthsToGoal)}</strong>.</li>
      </ul>
      <p class="fine">These worked figures update live: change a number in the <a href="#/planner">Planner</a> and this page recomputes.</p>
    </article>
    <article class="card">
      <h3>The 50/30/20 rule of thumb</h3>
      <p>The starting targets — 50% of income to needs, 30% to wants, 20% to savings and extra debt payoff — are a widely used rule of thumb for sorting a budget, offered here as a first draft to argue with. Households in expensive housing markets often cannot hold needs to 50% and do better with 60/20/20; a household clearing expensive debt may aim savings higher for a while. The Planner lets you set any split that totals 100%.</p>
      <p>Needs are the bills that keep the household running: housing, utilities, groceries, transport, insurance, minimum debt payments. Wants are the choices on top: eating out, subscriptions, trips, gifts. Savings covers money set aside and debt paid faster than the minimum. Where a category belongs is the household's call — the Planner's group menu moves any category between the three.</p>
    </article>
    <article class="card">
      <h3>Assumptions and limits</h3>
      <ul>
        <li>The budget is monthly. Irregular income or bills can be entered as a monthly average.</li>
        <li>Goal dates assume the same contribution every month, with no interest, fees, tax or inflation added. They are arithmetic, not forecasts.</li>
        <li>“Actual so far” is whatever you type; the site cannot see bank accounts and never asks to.</li>
        <li>Amounts are shown rounded to whole dollars; the Planner keeps the cents you type.</li>
      </ul>
      <p><strong>This site is an educational budgeting tool, not personal financial advice.</strong> It does the arithmetic on figures you supply and shows its workings; decisions about debt, investing or insurance deserve advice fitted to your situation.</p>
    </article>
  </section>`;
}

export function dataView(state, calc, ctx) {
  return `
  <section class="page" aria-labelledby="data-title">
    <h2 id="data-title">Your data</h2>
    ${exampleBanner(ctx)}
    <article class="card">
      <h3>Where your figures live</h3>
      <p>Your budget is stored only in this browser's local storage on this device. Nothing is uploaded, tracked or shared — the site makes no network requests at all. Export a copy below to move it to another browser or keep a backup.</p>
      ${ctx.message ? `<p class="banner" role="status">${escapeHtml(ctx.message)}</p>` : ''}
    </article>
    <article class="card">
      <h3>Export</h3>
      <label class="field"><span>Your budget as JSON</span><textarea rows="10" readonly data-export>${escapeHtml(ctx.exportText)}</textarea></label>
      <div class="button-row">
        <button type="button" data-action="download-data">Download larder-ledger.json</button>
        <button type="button" data-action="select-export">Select the JSON</button>
      </div>
    </article>
    <article class="card">
      <h3>Import</h3>
      <label class="field"><span>Paste a Larder Ledger JSON export</span><textarea rows="6" data-import placeholder="Paste JSON here"></textarea></label>
      <div class="button-row">
        <button type="button" data-action="import-data">Import pasted JSON</button>
        <label class="file-button">Import from a file<input type="file" accept=".json,application/json" data-import-file hidden></label>
      </div>
      <p class="fine">Importing replaces the current budget. Export first if you want to keep it.</p>
    </article>
    <article class="card">
      <h3>Start over</h3>
      <div class="button-row">
        <button type="button" data-action="reset-example">Restore the example household</button>
        <button type="button" data-action="clear-all">Start from zeros</button>
      </div>
      <p class="fine">Both ask before replacing your figures.</p>
    </article>
  </section>`;
}
