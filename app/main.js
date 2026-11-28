// main.js — Larder Ledger's wiring: state, routing, storage and events.
// The pages themselves are built in views.js and every number in them
// comes from budget.js; this file only moves data between the two and
// the browser. State is kept in localStorage under one key and never
// leaves the device.

import {
  applyScenario,
  bucketShares,
  bucketTotals,
  cleanAmount,
  emergencyPlan,
  goalPlan,
  leftToAssign,
  plannedSpending,
  actualSpending,
  savingsRate,
  scenarioPlan,
  targetAmounts,
  totalIncome,
} from './budget.js';
import { emptyState, exampleState, looksLikeState } from './data.js';
import { dataView, goalsView, guideView, overviewView, plannerView, scenariosView } from './views.js';

const STORAGE_KEY = 'larder-ledger-v1';
const PAGES = {
  overview: overviewView,
  planner: plannerView,
  goals: goalsView,
  scenarios: scenariosView,
  guide: guideView,
  data: dataView,
};

let state = loadState();
let usingExample = loadExampleFlag();
let undoSnapshot = null;
let dataMessage = '';
let idCounter = 0;

function nextId(prefix) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (looksLikeState(parsed.state)) return parsed.state;
    }
  } catch {
    // Storage unavailable or unreadable: fall back to the example.
  }
  return exampleState();
}

function loadExampleFlag() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw).example !== false;
  } catch {
    // Same fallback as loadState.
  }
  return true;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, example: usingExample }));
  } catch {
    // A browser that refuses storage still gets a working page for the visit.
  }
}

function computeCalc() {
  const income = totalIncome(state);
  const goalPlans = {};
  for (const goal of state.goals) goalPlans[goal.id] = goalPlan(goal);
  return {
    income,
    totals: bucketTotals(state),
    planned: plannedSpending(state),
    actual: actualSpending(state),
    left: leftToAssign(state),
    shares: bucketShares(state),
    rate: savingsRate(state),
    targets: targetAmounts(income, state.targets),
    emergency: emergencyPlan(state),
    goalPlans,
    scenario: scenarioPlan(state, state.scenario),
  };
}

function currentPage() {
  const name = location.hash.replace('#/', '').split('/')[0];
  return PAGES[name] ? name : 'overview';
}

function render(preserveKey) {
  const page = currentPage();
  const calc = computeCalc();
  const ctx = {
    example: usingExample,
    canUndo: undoSnapshot !== null,
    message: dataMessage,
    exportText: JSON.stringify(state, null, 2),
  };
  document.getElementById('view').innerHTML = PAGES[page](state, calc, ctx);
  for (const link of document.querySelectorAll('nav a[data-page]')) {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = `Larder Ledger — ${page[0].toUpperCase()}${page.slice(1)}`;
  if (preserveKey) {
    const field = document.querySelector(`[data-focus-key="${preserveKey}"]`);
    if (field) {
      field.focus();
      if (typeof field.setSelectionRange === 'function' && field.type !== 'number' && field.type !== 'range') {
        const end = field.value.length;
        field.setSelectionRange(end, end);
      }
    }
  }
}

function focusKeyOf(field) {
  return [field.dataset.kind, field.dataset.id, field.dataset.field, field.dataset.bucket]
    .filter(Boolean)
    .join('|');
}

function markTouched() {
  usingExample = false;
  saveState();
}

function findCategory(id) {
  return state.categories.find((category) => category.id === id);
}

function findIncome(id) {
  return state.income.find((line) => line.id === id);
}

function findGoal(id) {
  return state.goals.find((goal) => goal.id === id);
}

function handleField(field) {
  const kind = field.dataset.kind;
  if (!kind) return;
  const key = focusKeyOf(field);
  if (kind === 'income-label') {
    const line = findIncome(field.dataset.id);
    if (line) line.label = field.value;
  } else if (kind === 'income-amount') {
    const line = findIncome(field.dataset.id);
    if (line) line.amount = cleanAmount(field.value);
  } else if (kind === 'cat-label') {
    const category = findCategory(field.dataset.id);
    if (category) category.label = field.value;
  } else if (kind === 'cat-planned') {
    const category = findCategory(field.dataset.id);
    if (category) category.planned = cleanAmount(field.value);
  } else if (kind === 'cat-actual') {
    const category = findCategory(field.dataset.id);
    if (category) category.actual = cleanAmount(field.value);
  } else if (kind === 'cat-bucket') {
    const category = findCategory(field.dataset.id);
    if (category) category.bucket = field.value;
  } else if (kind === 'target') {
    state.targets[field.dataset.bucket] = cleanAmount(field.value);
  } else if (kind === 'emergency') {
    state.emergency[field.dataset.field] = cleanAmount(field.value);
  } else if (kind === 'goal') {
    const goal = findGoal(field.dataset.id);
    if (goal) {
      goal[field.dataset.field] = field.dataset.field === 'label' ? field.value : cleanAmount(field.value);
    }
  } else if (kind === 'scenario') {
    state.scenario[field.dataset.field] = field.dataset.field === 'incomePct'
      ? Number(field.value) || 0
      : cleanAmount(field.value);
    saveState();
    render(key);
    return;
  } else {
    return;
  }
  markTouched();
  render(key);
}

function replaceState(next, example, message) {
  state = next;
  usingExample = example;
  undoSnapshot = null;
  dataMessage = message;
  saveState();
  render();
}

function handleAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'add-income') {
    state.income.push({ id: nextId('inc'), label: 'New income', amount: 0 });
    markTouched();
    render();
  } else if (action === 'remove-income') {
    state.income = state.income.filter((line) => line.id !== id);
    markTouched();
    render();
  } else if (action === 'add-category') {
    state.categories.push({ id: nextId('cat'), label: 'New category', bucket: button.dataset.bucket, planned: 0, actual: 0 });
    markTouched();
    render();
  } else if (action === 'remove-category') {
    state.categories = state.categories.filter((category) => category.id !== id);
    markTouched();
    render();
  } else if (action === 'preset-targets') {
    const [needs, wants, savings] = button.dataset.preset.split(',').map(Number);
    state.targets = { needs, wants, savings };
    markTouched();
    render();
  } else if (action === 'add-goal') {
    state.goals.push({ id: nextId('goal'), label: 'New goal', target: 1000, saved: 0, monthly: 0 });
    markTouched();
    render();
  } else if (action === 'remove-goal') {
    state.goals = state.goals.filter((goal) => goal.id !== id);
    markTouched();
    render();
  } else if (action === 'apply-scenario') {
    undoSnapshot = JSON.parse(JSON.stringify(state));
    state = applyScenario(state, state.scenario);
    markTouched();
    render();
  } else if (action === 'undo-apply') {
    if (undoSnapshot) {
      state = undoSnapshot;
      undoSnapshot = null;
      saveState();
      render();
    }
  } else if (action === 'download-data') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'larder-ledger.json';
    link.click();
    URL.revokeObjectURL(url);
  } else if (action === 'select-export') {
    const area = document.querySelector('[data-export]');
    if (area) {
      area.focus();
      area.select();
    }
  } else if (action === 'import-data') {
    const area = document.querySelector('[data-import]');
    importJson(area ? area.value : '');
  } else if (action === 'reset-example') {
    if (window.confirm('Replace your figures with the fictional example household?')) {
      replaceState(exampleState(), true, 'Example household restored.');
    }
  } else if (action === 'clear-all') {
    if (window.confirm('Replace your figures with a blank budget of zeros?')) {
      replaceState(emptyState(), false, 'Blank budget ready — type your figures in the Planner.');
    }
  }
}

function importJson(text) {
  try {
    const parsed = JSON.parse(text);
    if (!looksLikeState(parsed)) {
      dataMessage = 'That JSON is not a Larder Ledger budget, so nothing was changed.';
      render();
      return;
    }
    replaceState(parsed, false, 'Budget imported.');
  } catch {
    dataMessage = 'That text could not be read as JSON, so nothing was changed.';
    render();
  }
}

document.addEventListener('input', (event) => {
  const field = event.target.closest('[data-kind]');
  if (field) handleField(field);
});

document.addEventListener('change', (event) => {
  const fileInput = event.target.closest('[data-import-file]');
  if (fileInput && fileInput.files && fileInput.files[0]) {
    fileInput.files[0].text().then(importJson);
    return;
  }
  const field = event.target.closest('[data-kind]');
  if (field && field.tagName === 'SELECT') handleField(field);
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button) handleAction(button);
});

window.addEventListener('hashchange', () => render());

// Tag every field with a stable focus key after each render so typing in
// a field survives the re-render its own input triggers.
const observer = new MutationObserver(() => {
  for (const field of document.querySelectorAll('[data-kind]')) {
    field.dataset.focusKey = focusKeyOf(field);
  }
});
observer.observe(document.getElementById('view'), { childList: true, subtree: true });

render();
