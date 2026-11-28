// budget.js — every money calculation Larder Ledger makes, as pure
// functions of the budget state. Nothing here touches the DOM or storage,
// so the same module runs in the browser and under `node tests/...`.
//
// The model is deliberately plain and every figure on the site comes from
// these formulas:
//   planned spending  = needs planned + wants planned + savings planned
//   left to assign    = income - planned spending
//   savings rate      = savings planned / income
//   bucket share      = bucket planned / income
//   emergency target  = months of cover x monthly needs (planned)
//   months to a goal  = ceil((target - saved) / monthly contribution)

export const BUCKETS = ['needs', 'wants', 'savings'];

export const BUCKET_LABELS = {
  needs: 'Needs',
  wants: 'Wants',
  savings: 'Savings & extra debt payoff',
};

export function cleanAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

export function sumAmounts(items, field) {
  let total = 0;
  for (const item of items) total += cleanAmount(item[field]);
  return Math.round(total * 100) / 100;
}

export function totalIncome(state) {
  return sumAmounts(state.income, 'amount');
}

export function bucketTotals(state) {
  const totals = {
    needs: { planned: 0, actual: 0 },
    wants: { planned: 0, actual: 0 },
    savings: { planned: 0, actual: 0 },
  };
  for (const category of state.categories) {
    const bucket = totals[category.bucket] ? category.bucket : 'needs';
    totals[bucket].planned += cleanAmount(category.planned);
    totals[bucket].actual += cleanAmount(category.actual);
  }
  for (const bucket of BUCKETS) {
    totals[bucket].planned = Math.round(totals[bucket].planned * 100) / 100;
    totals[bucket].actual = Math.round(totals[bucket].actual * 100) / 100;
  }
  return totals;
}

export function plannedSpending(state) {
  const totals = bucketTotals(state);
  return totals.needs.planned + totals.wants.planned + totals.savings.planned;
}

export function actualSpending(state) {
  const totals = bucketTotals(state);
  return totals.needs.actual + totals.wants.actual + totals.savings.actual;
}

export function leftToAssign(state) {
  return Math.round((totalIncome(state) - plannedSpending(state)) * 100) / 100;
}

export function shareOfIncome(amount, income) {
  if (!(income > 0)) return 0;
  return amount / income;
}

export function savingsRate(state) {
  const totals = bucketTotals(state);
  return shareOfIncome(totals.savings.planned, totalIncome(state));
}

export function bucketShares(state) {
  const income = totalIncome(state);
  const totals = bucketTotals(state);
  return {
    needs: shareOfIncome(totals.needs.planned, income),
    wants: shareOfIncome(totals.wants.planned, income),
    savings: shareOfIncome(totals.savings.planned, income),
  };
}

export function targetAmounts(income, targets) {
  return {
    needs: (income * cleanAmount(targets.needs)) / 100,
    wants: (income * cleanAmount(targets.wants)) / 100,
    savings: (income * cleanAmount(targets.savings)) / 100,
  };
}

export function targetsSum(targets) {
  return cleanAmount(targets.needs) + cleanAmount(targets.wants) + cleanAmount(targets.savings);
}

export function monthsToGoal(target, saved, monthly) {
  const remaining = Math.max(0, cleanAmount(target) - cleanAmount(saved));
  if (remaining <= 0) return 0;
  const contribution = cleanAmount(monthly);
  if (contribution <= 0) return null;
  return Math.ceil(remaining / contribution);
}

export function goalProgress(target, saved) {
  const goal = cleanAmount(target);
  if (goal <= 0) return 0;
  return Math.min(1, cleanAmount(saved) / goal);
}

export function emergencyPlan(state) {
  const totals = bucketTotals(state);
  const essentials = totals.needs.planned;
  const months = Math.max(0, Math.round(cleanAmount(state.emergency.months)));
  const target = essentials * months;
  const saved = cleanAmount(state.emergency.saved);
  const monthly = cleanAmount(state.emergency.monthly);
  return {
    essentials,
    months,
    target,
    saved,
    monthly,
    remaining: Math.max(0, target - saved),
    progress: goalProgress(target, saved),
    monthsToGoal: monthsToGoal(target, saved, monthly),
  };
}

export function goalPlan(goal) {
  return {
    remaining: Math.max(0, cleanAmount(goal.target) - cleanAmount(goal.saved)),
    progress: goalProgress(goal.target, goal.saved),
    monthsToGoal: monthsToGoal(goal.target, goal.saved, goal.monthly),
  };
}

// A scenario changes three levers at once: income by a percentage, wants
// trimmed by a percentage, and an extra monthly amount moved from wants
// into savings. Money freed by the trim and the extra move both land in
// savings, and the emergency fund's monthly contribution grows by the same
// amount, so its finish date moves too. Needs never change in a scenario.
export function scenarioPlan(state, scenario) {
  const income = totalIncome(state);
  const totals = bucketTotals(state);
  const incomePct = Number(scenario.incomePct) || 0;
  const trimPct = Math.min(100, cleanAmount(scenario.trimWantsPct));
  const incomeAfter = Math.round(income * (1 + incomePct / 100) * 100) / 100;

  const wantsBefore = totals.wants.planned;
  const trimmed = Math.round(wantsBefore * (trimPct / 100) * 100) / 100;
  const wantsAfterTrim = wantsBefore - trimmed;
  const extraWanted = cleanAmount(scenario.extraSavings);
  const extraMoved = Math.min(extraWanted, wantsAfterTrim);
  const wantsAfter = wantsAfterTrim - extraMoved;

  const savingsBefore = totals.savings.planned;
  const savingsAfter = savingsBefore + trimmed + extraMoved;
  const needsPlanned = totals.needs.planned;
  const leftAfter = Math.round((incomeAfter - (needsPlanned + wantsAfter + savingsAfter)) * 100) / 100;

  const emergency = emergencyPlan(state);
  const emergencyMonthlyAfter = emergency.monthly + trimmed + extraMoved;

  return {
    incomeBefore: income,
    incomeAfter,
    wantsBefore,
    wantsAfter,
    trimmed,
    extraMoved,
    savingsBefore,
    savingsAfter,
    savingsRateBefore: shareOfIncome(savingsBefore, income),
    savingsRateAfter: shareOfIncome(savingsAfter, incomeAfter),
    leftBefore: leftToAssign(state),
    leftAfter,
    yearlySavingsBefore: savingsBefore * 12,
    yearlySavingsAfter: savingsAfter * 12,
    emergencyMonthsBefore: emergency.monthsToGoal,
    emergencyMonthsAfter: monthsToGoal(emergency.target, emergency.saved, emergencyMonthlyAfter),
    emergencyMonthlyAfter,
  };
}

// Applies a scenario to the planner itself: each wants category's planned
// amount shrinks by the trim, then the extra savings amount comes off the
// largest wants categories first, and the freed total is added to the
// first savings category (created if none exists). Income lines scale by
// the income percentage. Returns a new state; the input is not mutated.
export function applyScenario(state, scenario) {
  const plan = scenarioPlan(state, scenario);
  const incomePct = Number(scenario.incomePct) || 0;
  const trimPct = Math.min(100, cleanAmount(scenario.trimWantsPct));

  const income = state.income.map((line) => ({
    ...line,
    amount: Math.round(cleanAmount(line.amount) * (1 + incomePct / 100) * 100) / 100,
  }));

  let extraLeft = plan.extraMoved;
  const categories = state.categories.map((category) => {
    if (category.bucket !== 'wants') return { ...category };
    let planned = Math.round(cleanAmount(category.planned) * (1 - trimPct / 100) * 100) / 100;
    if (extraLeft > 0) {
      const take = Math.min(extraLeft, planned);
      planned -= take;
      extraLeft -= take;
    }
    return { ...category, planned };
  });

  const freed = plan.trimmed + plan.extraMoved;
  const firstSavings = categories.findIndex((category) => category.bucket === 'savings');
  if (firstSavings >= 0) {
    categories[firstSavings] = {
      ...categories[firstSavings],
      planned: cleanAmount(categories[firstSavings].planned) + freed,
    };
  } else if (freed > 0) {
    categories.push({
      id: 'cat-scenario-savings',
      label: 'Savings from scenario',
      bucket: 'savings',
      planned: freed,
      actual: 0,
    });
  }

  return {
    ...state,
    income,
    categories,
    emergency: { ...state.emergency, monthly: plan.emergencyMonthlyAfter },
  };
}

export function topCategories(state, count) {
  return [...state.categories]
    .sort((a, b) => cleanAmount(b.planned) - cleanAmount(a.planned))
    .slice(0, count);
}
