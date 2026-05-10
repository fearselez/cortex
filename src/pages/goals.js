/**
 * CORTEX v2 — Goals Page
 */
import { getGoals, addGoal, updateGoal, deleteGoal } from '../db.js';
import { showToast } from '../utils.js';
import { createPanel, closePanel, createFab } from '../panel.js';

export async function renderGoals() {
  const goals = await getGoals();
  const active = goals.filter(g => !g.completed);
  const done = goals.filter(g => g.completed);

  const goalCard = (g) => `
    <div class="card goal-card" id="goal-${g.id}">
      <div class="goal-card__header">
        <div>
          <div class="text-base font-bold">${g.completed ? '✅ ' : '🎯 '}${g.title}</div>
          ${g.deadline ? `<div class="text-xs text-muted mt-sm">Дедлайн: ${g.deadline}</div>` : ''}
        </div>
        <div class="flex gap-sm">
          ${!g.completed ? `<button class="btn btn--ghost btn--sm" onclick="window.__completeGoal(${g.id})" style="width:auto;padding:8px 12px;">✓</button>` : ''}
          <button class="del-btn" onclick="window.__deleteGoal(${g.id})">🗑</button>
        </div>
      </div>
      ${g.description ? `<div class="text-sm text-muted mt-sm">${g.description}</div>` : ''}
      ${g.progress > 0 ? `
        <div class="goal-card__progress mt-sm">
          <div class="flex flex-between items-center mb-sm">
            <span class="text-xs text-muted">Прогрес</span>
            <span class="text-xs font-bold text-accent">${g.progress}%</span>
          </div>
          <div class="progress"><div class="progress__fill" style="width:${g.progress}%"></div></div>
        </div>
      ` : ''}
      ${!g.completed && g.progress < 100 ? `
        <div class="flex gap-sm mt-sm">
          <input type="range" min="0" max="100" value="${g.progress}" class="input" style="padding:8px" onchange="window.__updateProgress(${g.id}, this.value)" />
        </div>
      ` : ''}
    </div>
  `;

  setTimeout(() => createFab(() => window.__openAddGoal()), 50);

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">🎯 Цілі</h2>
        <div class="badge badge--accent">${active.length} активних</div>
      </div>
      ${active.length > 0 ? `<div class="stack--sm">${active.map(goalCard).join('')}</div>` : `
        <div class="empty"><div class="empty__icon">🎯</div><div class="empty__text">Запиши чого хочеш досягти.<br/>Конкретно. Вимірювано. З дедлайном.</div></div>
      `}
      ${done.length > 0 ? `
        <div class="mt-lg">
          <div class="text-sm font-bold text-success mb-sm">✅ Досягнуті (${done.length})</div>
          <div class="stack--sm">${done.map(goalCard).join('')}</div>
        </div>
      ` : ''}
    </div>
  `;
}

window.__openAddGoal = function() {
  createPanel('add-goal', '➕ Нова ціль', `
    <input type="text" class="input" id="goal-title" placeholder="Назва цілі" />
    <textarea class="input" id="goal-desc" placeholder="Опис: чому це важливо, як досягти"></textarea>
    <input type="date" class="input" id="goal-deadline" />
    <button class="btn btn--primary" onclick="window.__addGoal()">+ Додати ціль</button>
  `);
};

window.__addGoal = async function() {
  const title = document.getElementById('goal-title')?.value?.trim();
  if (!title) { showToast('Введи назву цілі!'); return; }
  await addGoal({
    title,
    description: document.getElementById('goal-desc')?.value?.trim() || '',
    deadline: document.getElementById('goal-deadline')?.value || ''
  });
  showToast('Ціль додано! 🎯');
  closePanel('add-goal');
  await rerender();
};

window.__completeGoal = async function(id) {
  await updateGoal(id, { completed: 1, progress: 100 });
  showToast('Ціль досягнута! 🏆');
  await rerender();
};

window.__updateProgress = async function(id, val) {
  await updateGoal(id, { progress: parseInt(val) });
};

window.__deleteGoal = async function(id) {
  await deleteGoal(id);
  showToast('Ціль видалено');
  await rerender();
};

async function rerender() {
  const { renderGoals } = await import('./goals.js');
  document.getElementById('app').innerHTML = await renderGoals();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/goals' } }));
}
