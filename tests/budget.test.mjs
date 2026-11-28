// budget.test.mjs — checks Larder Ledger's money maths against figures
// worked out by hand from the example household. Run: node tests/budget.test.mjs

import assert from 'node:assert/strict';
import {
  actualSpending,
  applyScenario,
  bucketShares,
  bucketTotals,
  cleanAmount,
  emergencyPlan,
  goalPlan,
  leftToAssign,
  monthsToGoal,
  plannedSpending,
  savingsRate,
  scenarioPlan,
  targetAmounts,
  targetsSum,
  totalIncome,
} from '../app/budget.js';
import { emptyState, exampleState, looksLikeState } from '../app/data.js';

let checks = 0;
function eq(actual, expected, label) {
  checks += 1;
  assert.equal(actual, expected, `${label}: expected ${expected}, got ${actual}`);
}
function near(actual, expected, label) {
  checks += 1;
  assert.ok(Math.abs(actual - expected) < 0.001, `${label}: expected ~${expected}, got ${actual}`);
}

const state = exampleState();

// Totals from the example household, added by hand.
eq(totalIncome(state), 6030, 'total income 4200+1650+180');
const totals = bucketTotals(state);
eq(totals.needs.planned, 3120, 'needs planned');
eq(totals.wants.planned, 1069, 'wants planned');
eq(totals.savings.planned, 1100, 'savings planned');
eq(totals.needs.actual, 3138, 'needs actual');
eq(totals.wants.actual, 1054, 'wants actual');
eq(plannedSpending(state), 5289, 'planned spending');
eq(actualSpending(state), 5292, 'actual spending');
eq(leftToAssign(state), 741, 'left to assign 6030-5289');
near(savingsRate(state), 1100 / 6030, 'savings rate');

const shares = bucketShares(state);
near(shares.needs, 3120 / 6030, 'needs share');
near(shares.wants, 1069 / 6030, 'wants share');
near(shares.savings, 1100 / 6030, 'savings share');
near(shares.needs + shares.wants + shares.savings + leftToAssign(state) / 6030, 1, 'shares plus leftover make 100%');

eq(targetsSum(state.targets), 100, '50/30/20 sums to 100');
const targets = targetAmounts(6030, state.targets);
eq(targets.needs, 3015, 'needs target amount');
eq(targets.wants, 1809, 'wants target amount');
eq(targets.savings, 1206, 'savings target amount');

// Emergency fund: 6 months of 3120 needs.
const emergency = emergencyPlan(state);
eq(emergency.essentials, 3120, 'essentials are planned needs');
eq(emergency.target, 18720, 'emergency target 6 x 3120');
eq(emergency.remaining, 14520, 'emergency remaining');
eq(emergency.monthsToGoal, 33, 'emergency months ceil(14520/450)');
near(emergency.progress, 4200 / 18720, 'emergency progress');

// Goals.
const laptop = goalPlan(state.goals[0]);
eq(laptop.remaining, 750, 'laptop remaining');
eq(laptop.monthsToGoal, 7, 'laptop months ceil(750/120)');
eq(monthsToGoal(1000, 1000, 50), 0, 'reached goal is 0 months');
eq(monthsToGoal(1000, 0, 0), null, 'no contribution means no finish date');

// Default scenario: trim wants 15%, move $100 more, income unchanged.
const plan = scenarioPlan(state, state.scenario);
near(plan.trimmed, 160.35, 'trim frees 15% of 1069');
eq(plan.extraMoved, 100, 'extra move');
near(plan.wantsAfter, 808.65, 'wants after scenario');
near(plan.savingsAfter, 1360.35, 'savings after scenario');
eq(plan.leftAfter, 741, 'moving money between groups leaves the leftover unchanged');
eq(plan.emergencyMonthsAfter, 21, 'emergency months after scenario ceil(14520/710.35)');
near(plan.yearlySavingsAfter, 16324.2, 'yearly savings after scenario');

// Income lever.
const raise = scenarioPlan(state, { trimWantsPct: 0, extraSavings: 0, incomePct: 10 });
eq(raise.incomeAfter, 6633, 'income +10%');
eq(raise.leftAfter, 1344, 'leftover grows by the raise');

// Extra move is capped by what wants hold after the trim.
const capped = scenarioPlan(state, { trimWantsPct: 100, extraSavings: 500, incomePct: 0 });
eq(capped.wantsAfter, 0, 'wants cannot go below zero');
eq(capped.extraMoved, 0, 'nothing left to move after a 100% trim');

// Applying the scenario rewrites the planner and keeps the totals honest.
const applied = applyScenario(state, state.scenario);
const appliedTotals = bucketTotals(applied);
near(appliedTotals.wants.planned, 808.65, 'applied wants total');
near(appliedTotals.savings.planned, 1360.35, 'applied savings total');
eq(plannedSpending(applied), 5289, 'applied plan still totals 5289');
eq(applied.emergency.monthly, 710.35, 'applied emergency contribution');
eq(totalIncome(state), 6030, 'applyScenario does not mutate the input');

// Edge cases: zeros and junk input never produce NaN or negatives.
const empty = emptyState();
eq(totalIncome(empty), 0, 'empty income');
eq(savingsRate(empty), 0, 'savings rate with no income is 0, not NaN');
eq(bucketShares(empty).needs, 0, 'share with no income is 0');
eq(emergencyPlan(empty).monthsToGoal, 0, 'zero target is already reached');
eq(cleanAmount('abc'), 0, 'non-numeric amount cleans to 0');
eq(cleanAmount(-50), 0, 'negative amount cleans to 0');
eq(cleanAmount('12.345'), 12.35, 'amounts round to cents');
eq(looksLikeState(exampleState()), true, 'example state validates');
eq(looksLikeState({ hello: 'world' }), false, 'foreign JSON is refused');
eq(looksLikeState(null), false, 'null is refused');

console.log(`budget.test.mjs: all ${checks} checks passed`);
