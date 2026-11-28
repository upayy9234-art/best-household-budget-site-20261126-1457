// data.js — the budget Larder Ledger opens with.
//
// This is a fictional example household, labelled as an example everywhere
// it appears on the site. It exists so every page, chart and scenario has
// real figures to work with before a household types its own. The numbers
// are monthly, in US dollars, for two adults renting a two-bedroom flat.

export const EXAMPLE_LABEL = 'Example household (fictional) — replace these figures with your own';

export function exampleState() {
  return {
    income: [
      { id: 'inc-main', label: 'Salary — main job', amount: 4200 },
      { id: 'inc-partner', label: 'Salary — partner, part time', amount: 1650 },
      { id: 'inc-side', label: 'Weekend market stall', amount: 180 },
    ],
    categories: [
      { id: 'cat-rent', label: 'Rent', bucket: 'needs', planned: 1650, actual: 1650 },
      { id: 'cat-utilities', label: 'Utilities & water', bucket: 'needs', planned: 210, actual: 196 },
      { id: 'cat-groceries', label: 'Groceries', bucket: 'needs', planned: 620, actual: 664 },
      { id: 'cat-transport', label: 'Transport & fuel', bucket: 'needs', planned: 240, actual: 228 },
      { id: 'cat-insurance', label: 'Insurance', bucket: 'needs', planned: 185, actual: 185 },
      { id: 'cat-phone', label: 'Phone & internet', bucket: 'needs', planned: 95, actual: 95 },
      { id: 'cat-debt-min', label: 'Minimum card payment', bucket: 'needs', planned: 120, actual: 120 },
      { id: 'cat-dining', label: 'Eating out', bucket: 'wants', planned: 320, actual: 371 },
      { id: 'cat-subs', label: 'Streaming & apps', bucket: 'wants', planned: 54, actual: 54 },
      { id: 'cat-hobbies', label: 'Hobbies', bucket: 'wants', planned: 180, actual: 142 },
      { id: 'cat-trips', label: 'Weekend trips', bucket: 'wants', planned: 220, actual: 190 },
      { id: 'cat-gifts', label: 'Gifts', bucket: 'wants', planned: 90, actual: 75 },
      { id: 'cat-care', label: 'Personal care', bucket: 'wants', planned: 110, actual: 118 },
      { id: 'cat-coffee', label: 'Coffee & snacks', bucket: 'wants', planned: 95, actual: 104 },
      { id: 'cat-emergency', label: 'Emergency fund', bucket: 'savings', planned: 450, actual: 450 },
      { id: 'cat-retirement', label: 'Retirement top-up', bucket: 'savings', planned: 380, actual: 380 },
      { id: 'cat-debt-extra', label: 'Extra card payoff', bucket: 'savings', planned: 150, actual: 150 },
      { id: 'cat-holiday', label: 'Holiday savings', bucket: 'savings', planned: 120, actual: 120 },
    ],
    targets: { needs: 50, wants: 30, savings: 20 },
    emergency: { months: 6, saved: 4200, monthly: 450 },
    goals: [
      { id: 'goal-laptop', label: 'Replacement laptop', target: 1400, saved: 650, monthly: 120 },
      { id: 'goal-trip', label: 'Family trip next summer', target: 3000, saved: 900, monthly: 120 },
      { id: 'goal-car', label: 'Car repair cushion', target: 2000, saved: 500, monthly: 80 },
    ],
    scenario: { trimWantsPct: 15, extraSavings: 100, incomePct: 0 },
  };
}

export function emptyState() {
  return {
    income: [{ id: 'inc-1', label: 'Monthly income', amount: 0 }],
    categories: [
      { id: 'cat-1', label: 'Housing', bucket: 'needs', planned: 0, actual: 0 },
      { id: 'cat-2', label: 'Food', bucket: 'needs', planned: 0, actual: 0 },
      { id: 'cat-3', label: 'Fun', bucket: 'wants', planned: 0, actual: 0 },
      { id: 'cat-4', label: 'Savings', bucket: 'savings', planned: 0, actual: 0 },
    ],
    targets: { needs: 50, wants: 30, savings: 20 },
    emergency: { months: 6, saved: 0, monthly: 0 },
    goals: [{ id: 'goal-1', label: 'First goal', target: 1000, saved: 0, monthly: 0 }],
    scenario: { trimWantsPct: 10, extraSavings: 50, incomePct: 0 },
  };
}

export function looksLikeState(value) {
  if (!value || typeof value !== 'object') return false;
  if (!Array.isArray(value.income) || !Array.isArray(value.categories)) return false;
  if (!value.targets || typeof value.targets !== 'object') return false;
  if (!value.emergency || typeof value.emergency !== 'object') return false;
  if (!Array.isArray(value.goals)) return false;
  if (!value.scenario || typeof value.scenario !== 'object') return false;
  return true;
}
