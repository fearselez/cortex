/**
 * CORTEX v2 — Schedule Editor Page
 */
import { getScheduleBlocks, addScheduleBlock, updateScheduleBlock, deleteScheduleBlock } from '../db.js';
import { showToast } from '../utils.js';

const ICONS = ['📋','💻','🏋️','🍽','📚','💤','🧘','☕','🚿','🚶','💰','📞','✍️','🎯','🧹'];

export async function renderSchedule() {
  const blocks = await getScheduleBlocks();

  const blocksHtml = blocks.length > 0
    ? blocks.map(b => `
        <div class="card schedule-item" id="sched-${b.id}">
          <div class="schedule-item__time">${b.time}</div>
          <div class="schedule-item__line"></div>
          <div class="schedule-item__content">
            <div class="flex flex-between items-center">
              <div class="schedule-item__title">${b.icon || '📋'} ${b.title}</div>
              <button class="del-btn" onclick="window.__deleteBlock(${b.id})">🗑</button>
            </div>
            ${b.description ? `<div class="schedule-item__desc">${b.description}</div>` : ''}
            <div class="text-xs text-dim mt-sm">${b.time}${b.endTime ? ' — ' + b.endTime : ''}</div>
          </div>
        </div>
      `).join('')
    : `<div class="empty"><div class="empty__icon">📅</div><div class="empty__text">Додай блоки свого розпорядку дня</div></div>`;

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">📅 Розпорядок</h2>
        <div class="badge badge--cyan">${blocks.length} блоків</div>
      </div>

      <div class="stack--sm">${blocksHtml}</div>

      <!-- Add Block Form -->
      <div class="card card--glass stack--sm" id="add-block-form">
        <div class="text-sm font-bold">➕ Новий блок</div>
        <div class="flex gap-sm">
          <div style="flex:1">
            <label class="input-label">Початок</label>
            <input type="time" class="input" id="block-time" value="08:00" />
          </div>
          <div style="flex:1">
            <label class="input-label">Кінець</label>
            <input type="time" class="input" id="block-end" value="09:00" />
          </div>
        </div>
        <div>
          <label class="input-label">Іконка</label>
          <div class="flex gap-sm" style="flex-wrap:wrap;" id="icon-picker">
            ${ICONS.map((ic, i) => `<button class="option-btn ${i === 0 ? 'option-btn--selected' : ''}" data-icon="${ic}" onclick="window.__pickIcon(this)" style="flex:0;min-width:42px;padding:8px">${ic}</button>`).join('')}
          </div>
        </div>
        <input type="text" class="input" id="block-title" placeholder="Назва (напр. Тренування)" />
        <input type="text" class="input" id="block-desc" placeholder="Опис (необов'язково)" />
        <button class="btn btn--primary" onclick="window.__addBlock()" id="btn-add-block">+ Додати блок</button>
      </div>
    </div>
  `;
}

window.__pickIcon = function(btn) {
  document.querySelectorAll('#icon-picker .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__addBlock = async function() {
  const time = document.getElementById('block-time')?.value;
  const endTime = document.getElementById('block-end')?.value;
  const title = document.getElementById('block-title')?.value?.trim();
  const description = document.getElementById('block-desc')?.value?.trim() || '';
  const icon = document.querySelector('#icon-picker .option-btn--selected')?.dataset?.icon || '📋';

  if (!title) { showToast('Введи назву блоку!'); return; }
  if (!time) { showToast('Встанови час!'); return; }

  await addScheduleBlock({ time, endTime, title, description, icon });
  showToast('Блок додано! 📅');
  await rerender();
};

window.__deleteBlock = async function(id) {
  await deleteScheduleBlock(id);
  showToast('Блок видалено');
  await rerender();
};

async function rerender() {
  const { renderSchedule } = await import('./schedule.js');
  document.getElementById('app').innerHTML = await renderSchedule();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/schedule' } }));
}
