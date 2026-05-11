/**
 * CORTEX — Заборонено Page
 * Список того що заборонено робити + наслідки порушення
 */
import { getActiveForbidden, addForbidden, updateForbidden, deleteForbidden } from '../db.js';
import { showToast } from '../utils.js';
import { createPanel, closePanel, createFab } from '../panel.js';

export async function renderForbidden() {
  const items = await getActiveForbidden();

  const itemCard = (item) => `
    <div class="card forbidden-card" id="forbidden-${item.id}">
      <div class="flex flex-between items-center">
        <div class="text-base font-bold" style="flex:1;">🚫 ${item.action}</div>
        <div class="flex gap-sm" style="flex-shrink:0;">
          <button class="del-btn" onclick="event.stopPropagation(); window.__editForbidden(${item.id})" style="color:var(--t2)">✏️</button>
          <button class="del-btn" onclick="event.stopPropagation(); window.__deleteForbidden(${item.id})">🗑</button>
        </div>
      </div>
      ${item.consequence ? `
        <div class="forbidden-card__consequence mt-sm" onclick="window.__toggleConsequence(${item.id})">
          <div class="text-xs font-bold text-danger mb-sm" style="cursor:pointer;">⚠️ Наслідки (натисни) ▾</div>
          <div class="text-sm text-muted" id="consequence-${item.id}" style="display:none;white-space:pre-line;line-height:1.6;">${item.consequence}</div>
        </div>
      ` : ''}
    </div>
  `;

  setTimeout(() => createFab(() => window.__openAddForbidden()), 50);

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">🚫 Заборонено</h2>
        <div class="badge badge--danger">${items.length} пунктів</div>
      </div>
      <p class="text-sm text-muted">Рішення прийняті заздалегідь. Порушення = наслідки.</p>

      ${items.length > 0 ? `<div class="stack--sm">${items.map(itemCard).join('')}</div>` : `
        <div class="empty">
          <div class="empty__icon">🚫</div>
          <div class="empty__text">Додай те, що тобі заборонено робити.<br/>І напиши наслідки — щоб не забув.</div>
        </div>
      `}
    </div>
  `;
}

window.__toggleConsequence = function(id) {
  const el = document.getElementById(`consequence-${id}`);
  if (el) el.style.display = el.style.display === 'none' ? '' : 'none';
};

window.__openAddForbidden = function() {
  createPanel('add-forbidden', '➕ Нова заборона', `
    <input type="text" class="input" id="forbidden-action" placeholder="Що заборонено (напр. скролити TikTok)" />
    <textarea class="input" id="forbidden-consequence" placeholder="Наслідки якщо порушиш (напр. 50 бурпі + скинути streak)" style="min-height:120px"></textarea>
    <button class="btn btn--primary" onclick="window.__addForbidden()">+ Додати заборону</button>
  `);
};

window.__addForbidden = async function() {
  const action = document.getElementById('forbidden-action')?.value?.trim();
  if (!action) { showToast('Напиши що заборонено!'); return; }
  await addForbidden({
    action,
    consequence: document.getElementById('forbidden-consequence')?.value?.trim() || ''
  });
  showToast('Заборону додано! 🚫');
  closePanel('add-forbidden');
  await rerender();
};

window.__editForbidden = async function(id) {
  const { getActiveForbidden } = await import('../db.js');
  const items = await getActiveForbidden();
  const item = items.find(x => x.id === id);
  if (!item) return;

  createPanel('edit-forbidden', '✏️ Редагувати заборону', `
    <input type="text" class="input" id="edit-forbidden-action" value="${item.action}" placeholder="Що заборонено" />
    <textarea class="input" id="edit-forbidden-consequence" placeholder="Наслідки" style="min-height:120px">${item.consequence || ''}</textarea>
    <button class="btn btn--primary" onclick="window.__saveEditForbidden(${id})">💾 Зберегти</button>
  `);
};

window.__saveEditForbidden = async function(id) {
  const action = document.getElementById('edit-forbidden-action')?.value?.trim();
  if (!action) { showToast('Напиши що заборонено!'); return; }
  await updateForbidden(id, {
    action,
    consequence: document.getElementById('edit-forbidden-consequence')?.value?.trim() || ''
  });
  showToast('Оновлено! ✏️');
  closePanel('edit-forbidden');
  await rerender();
};

window.__deleteForbidden = async function(id) {
  await deleteForbidden(id);
  showToast('Заборону видалено');
  await rerender();
};

async function rerender() {
  const { renderForbidden } = await import('./forbidden.js');
  document.getElementById('app').innerHTML = await renderForbidden();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/forbidden' } }));
}
