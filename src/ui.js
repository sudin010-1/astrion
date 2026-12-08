export const element = (selector, parent = document) => parent.querySelector(selector);
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const number = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });
export const format = value => number.format(value);
export const getSaved = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
};
export const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* Storage can be disabled. */ }
};
export const source = (url, name = 'Source') =>
  `<a class="source" href="${url}" target="_blank" rel="noopener">${name} ↗</a>`;

const icons = {
  overview: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  earth: '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="4" ry="8"/><path d="M4 12h16"/>',
  solar: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-35 12 12)"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14m-7-7v14"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>'
};
export const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
export const cameraButtons = (directions = false) => `<div class="camera-buttons" role="group" aria-label="Camera controls">${(directions ? ['left','right','up','down','plus','minus','reset'] : ['plus','minus','reset']).map(name => `<button type="button" data-camera="${name}" aria-label="${{plus:'Zoom in',minus:'Zoom out',reset:'Reset camera',left:'Orbit left',right:'Orbit right',up:'Orbit up',down:'Orbit down'}[name]}" title="${{plus:'Zoom in',minus:'Zoom out',reset:'Reset camera',left:'Orbit left',right:'Orbit right',up:'Orbit up',down:'Orbit down'}[name]}">${icon(name)}</button>`).join('')}</div>`;
export const pageHeader = (title, description) => `<header class="page-heading"><h1>${title}</h1><p>${description}</p></header>`;
