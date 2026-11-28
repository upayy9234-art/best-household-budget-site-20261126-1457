// charts.js — the site's charts as inline SVG and CSS bars, built from
// the numbers budget.js returns. No chart library: a donut is three
// stroked circles, and a bar is a div with a width. Colours match the
// bucket colours used across the site (needs green, wants terracotta,
// savings blue), always paired with a text label so colour is never the
// only signal.

import { escapeHtml } from './format.js';

export const BUCKET_COLORS = {
  needs: '#2e6b46',
  wants: '#b85c28',
  savings: '#2c5f8a',
};

export function donutChart(parts, centerTop, centerBottom) {
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  let offset = 0;
  const segments = parts
    .map((part) => {
      const fraction = total > 0 ? Math.max(0, part.value) / total : 0;
      const length = fraction * circumference;
      const dash = `${length.toFixed(2)} ${(circumference - length).toFixed(2)}`;
      const segment = `<circle cx="110" cy="110" r="${radius}" fill="none" stroke="${part.color}" stroke-width="30" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 110 110)"><title>${escapeHtml(part.label)}</title></circle>`;
      offset += length;
      return segment;
    })
    .join('');
  const empty = total <= 0
    ? `<circle cx="110" cy="110" r="${radius}" fill="none" stroke="#d8cfc0" stroke-width="30"></circle>`
    : '';
  return `<svg class="donut" viewBox="0 0 220 220" role="img" aria-label="${escapeHtml(centerTop)} ${escapeHtml(centerBottom)}">${empty}${segments}<text x="110" y="104" text-anchor="middle" class="donut-top">${escapeHtml(centerTop)}</text><text x="110" y="128" text-anchor="middle" class="donut-bottom">${escapeHtml(centerBottom)}</text></svg>`;
}

export function shareBar(label, share, targetShare, color, amountText) {
  const width = Math.min(100, Math.max(0, share * 100));
  const targetLeft = Math.min(100, Math.max(0, targetShare * 100));
  return `<div class="share-row">
    <div class="share-head"><span class="swatch" style="background:${color}"></span><span class="share-label">${escapeHtml(label)}</span><span class="share-amount">${escapeHtml(amountText)}</span></div>
    <div class="share-track"><div class="share-fill" style="width:${width.toFixed(1)}%;background:${color}"></div><div class="share-target" style="left:${targetLeft.toFixed(1)}%" title="Target"></div></div>
  </div>`;
}

export function progressBar(fraction, color, label) {
  const width = Math.min(100, Math.max(0, fraction * 100));
  return `<div class="progress" role="img" aria-label="${escapeHtml(label)}"><div class="progress-fill" style="width:${width.toFixed(1)}%;background:${color}"></div></div>`;
}

export function legendList(parts) {
  const items = parts
    .map(
      (part) =>
        `<li><span class="swatch" style="background:${part.color}"></span><span class="legend-label">${escapeHtml(part.label)}</span><span class="legend-value">${escapeHtml(part.valueText)}</span></li>`,
    )
    .join('');
  return `<ul class="legend">${items}</ul>`;
}
