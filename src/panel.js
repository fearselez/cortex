/**
 * CORTEX — Slide-up Panel System
 * Used on all pages with add forms
 */

let panelOpen = false;

export function createPanel(id, title, formHtml) {
  // Remove existing
  removePanel(id);

  const overlay = document.createElement('div');
  overlay.className = 'panel-overlay';
  overlay.id = `${id}-overlay`;
  overlay.onclick = () => closePanel(id);

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.id = `${id}-panel`;
  panel.innerHTML = `
    <div class="panel__handle"></div>
    <div class="panel__title">${title}</div>
    <div class="stack--sm">${formHtml}</div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(panel);

  // Animate in
  requestAnimationFrame(() => {
    overlay.classList.add('panel-overlay--visible');
    panel.classList.add('panel--visible');
  });

  panelOpen = true;
  updateFab();
}

export function closePanel(id) {
  const overlay = document.getElementById(`${id}-overlay`);
  const panel = document.getElementById(`${id}-panel`);
  if (overlay) { overlay.classList.remove('panel-overlay--visible'); setTimeout(() => overlay.remove(), 300); }
  if (panel) { panel.classList.remove('panel--visible'); setTimeout(() => panel.remove(), 350); }
  panelOpen = false;
  updateFab();
}

export function removePanel(id) {
  document.getElementById(`${id}-overlay`)?.remove();
  document.getElementById(`${id}-panel`)?.remove();
  panelOpen = false;
}

export function createFab(onClickFn) {
  let fab = document.getElementById('cortex-fab');
  if (!fab) {
    fab = document.createElement('button');
    fab.id = 'cortex-fab';
    fab.className = 'fab';
    fab.innerHTML = '+';
    document.body.appendChild(fab);
  }
  fab.onclick = onClickFn;
  fab.style.display = 'flex';
  return fab;
}

export function removeFab() {
  const fab = document.getElementById('cortex-fab');
  if (fab) fab.style.display = 'none';
}

function updateFab() {
  const fab = document.getElementById('cortex-fab');
  if (fab) fab.classList.toggle('fab--open', panelOpen);
}

// Close panels on navigation
window.addEventListener('hashchange', () => {
  document.querySelectorAll('.panel-overlay').forEach(el => el.remove());
  document.querySelectorAll('.panel').forEach(el => el.remove());
  panelOpen = false;
  removeFab();
});
