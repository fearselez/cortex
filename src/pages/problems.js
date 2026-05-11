/**
 * CORTEX — Головні проблеми Page
 * Проблеми + їх рішення. Фіксуєш проблему — описуєш рішення.
 */
import { getProblems, addProblem, updateProblem, deleteProblem } from '../db.js';
import { showToast } from '../utils.js';
import { createPanel, closePanel, createFab } from '../panel.js';

const PRIORITY_MAP = {
  high:   { label: 'Критична', badge: 'badge--danger', icon: '🔴' },
  medium: { label: 'Середня',  badge: 'badge--warn',   icon: '🟡' },
  low:    { label: 'Низька',   badge: 'badge--cyan',   icon: '🔵' }
};

export async function renderProblems() {
  const problems = await getProblems();
  const unsolved = problems.filter(p => !p.solved);
  const solved = problems.filter(p => p.solved);

  const problemCard = (p) => {
    const pri = PRIORITY_MAP[p.priority] || PRIORITY_MAP.medium;
    return `
      <div class="card problem-card ${p.solved ? 'problem-card--solved' : ''}" id="problem-${p.id}">
        <div class="flex flex-between items-center">
          <div style="flex:1;min-width:0">
            <div class="flex items-center gap-sm">
              <span class="badge ${pri.badge}">${pri.icon} ${pri.label}</span>
              ${p.solved ? '<span class="badge badge--success">✅ Вирішено</span>' : ''}
            </div>
            <div class="text-base font-bold mt-sm">${p.title}</div>
          </div>
          <div class="flex gap-sm" style="flex-shrink:0;">
            <button class="del-btn" onclick="event.stopPropagation(); window.__editProblem(${p.id})" style="color:var(--t2)">✏️</button>
            <button class="del-btn" onclick="event.stopPropagation(); window.__deleteProblem(${p.id})">🗑</button>
          </div>
        </div>
        ${p.description ? `<div class="text-sm text-muted mt-sm">${p.description}</div>` : ''}
        ${p.solution ? `
          <div class="problem-card__solution mt-sm">
            <div class="text-xs font-bold text-success mb-sm">💡 Рішення:</div>
            <div class="text-sm" style="color:var(--t2);line-height:1.6;white-space:pre-line">${p.solution}</div>
          </div>
        ` : ''}
        ${!p.solved ? `
          <button class="btn btn--ghost btn--sm mt-sm" onclick="window.__solveProblem(${p.id})" style="width:auto;padding:8px 16px;">
            ✅ Вирішено
          </button>
        ` : ''}
      </div>
    `;
  };

  setTimeout(() => createFab(() => window.__openAddProblem()), 50);

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">🔴 Головні проблеми</h2>
        <div class="badge badge--danger">${unsolved.length} активних</div>
      </div>
      <p class="text-sm text-muted">Опиши проблему і її рішення. Коли розгубишся — подивись сюди.</p>

      ${unsolved.length > 0 ? `<div class="stack--sm">${unsolved.map(problemCard).join('')}</div>` : `
        <div class="empty">
          <div class="empty__icon">🔴</div>
          <div class="empty__text">Немає активних проблем.<br/>Додай проблему і запиши рішення.</div>
        </div>
      `}

      ${solved.length > 0 ? `
        <div class="mt-lg">
          <div class="text-sm font-bold text-success mb-sm" onclick="window.__toggleSolvedProblems()" style="cursor:pointer;">
            ✅ Вирішені (${solved.length}) ▾
          </div>
          <div class="stack--sm" id="solved-problems-list" style="display:none">
            ${solved.map(problemCard).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

// --- Panel: Add / Edit ---
window.__openAddProblem = function() {
  createPanel('add-problem', '➕ Нова проблема', `
    <input type="text" class="input" id="problem-title" placeholder="Назва проблеми" />
    <textarea class="input" id="problem-desc" placeholder="Опис проблеми (контекст, деталі)"></textarea>
    <textarea class="input" id="problem-solution" placeholder="Рішення: що робити, коли ця проблема виникне" style="min-height:120px"></textarea>
    <div>
      <label class="input-label">Пріоритет</label>
      <div class="option-group" id="problem-priority-group">
        <button class="option-btn" data-val="high" onclick="window.__selectPriority(this)">🔴 Критична</button>
        <button class="option-btn option-btn--selected" data-val="medium" onclick="window.__selectPriority(this)">🟡 Середня</button>
        <button class="option-btn" data-val="low" onclick="window.__selectPriority(this)">🔵 Низька</button>
      </div>
    </div>
    <button class="btn btn--primary" onclick="window.__addProblem()">+ Додати проблему</button>
  `);
};

window.__selectPriority = function(btn) {
  document.querySelectorAll('#problem-priority-group .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__addProblem = async function() {
  const title = document.getElementById('problem-title')?.value?.trim();
  if (!title) { showToast('Введи назву проблеми!'); return; }
  await addProblem({
    title,
    description: document.getElementById('problem-desc')?.value?.trim() || '',
    solution: document.getElementById('problem-solution')?.value?.trim() || '',
    priority: document.querySelector('#problem-priority-group .option-btn--selected')?.dataset?.val || 'medium'
  });
  showToast('Проблему додано! 🔴');
  closePanel('add-problem');
  await rerender();
};

window.__editProblem = async function(id) {
  const { getProblems } = await import('../db.js');
  const problems = await getProblems();
  const p = problems.find(x => x.id === id);
  if (!p) return;

  createPanel('edit-problem', '✏️ Редагувати проблему', `
    <input type="text" class="input" id="edit-problem-title" value="${p.title}" placeholder="Назва проблеми" />
    <textarea class="input" id="edit-problem-desc" placeholder="Опис проблеми">${p.description || ''}</textarea>
    <textarea class="input" id="edit-problem-solution" placeholder="Рішення" style="min-height:120px">${p.solution || ''}</textarea>
    <div>
      <label class="input-label">Пріоритет</label>
      <div class="option-group" id="edit-priority-group">
        <button class="option-btn ${p.priority === 'high' ? 'option-btn--selected' : ''}" data-val="high" onclick="window.__selectEditPriority(this)">🔴 Критична</button>
        <button class="option-btn ${p.priority === 'medium' || !p.priority ? 'option-btn--selected' : ''}" data-val="medium" onclick="window.__selectEditPriority(this)">🟡 Середня</button>
        <button class="option-btn ${p.priority === 'low' ? 'option-btn--selected' : ''}" data-val="low" onclick="window.__selectEditPriority(this)">🔵 Низька</button>
      </div>
    </div>
    <button class="btn btn--primary" onclick="window.__saveEditProblem(${id})">💾 Зберегти</button>
  `);
};

window.__selectEditPriority = function(btn) {
  document.querySelectorAll('#edit-priority-group .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__saveEditProblem = async function(id) {
  const title = document.getElementById('edit-problem-title')?.value?.trim();
  if (!title) { showToast('Введи назву проблеми!'); return; }
  await updateProblem(id, {
    title,
    description: document.getElementById('edit-problem-desc')?.value?.trim() || '',
    solution: document.getElementById('edit-problem-solution')?.value?.trim() || '',
    priority: document.querySelector('#edit-priority-group .option-btn--selected')?.dataset?.val || 'medium'
  });
  showToast('Проблему оновлено! ✏️');
  closePanel('edit-problem');
  await rerender();
};

window.__solveProblem = async function(id) {
  await updateProblem(id, { solved: 1 });
  showToast('Проблему вирішено! ✅');
  await rerender();
};

window.__deleteProblem = async function(id) {
  await deleteProblem(id);
  showToast('Проблему видалено');
  await rerender();
};

window.__toggleSolvedProblems = function() {
  const list = document.getElementById('solved-problems-list');
  if (list) {
    list.style.display = list.style.display === 'none' ? '' : 'none';
  }
};

async function rerender() {
  const { renderProblems } = await import('./problems.js');
  document.getElementById('app').innerHTML = await renderProblems();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/problems' } }));
}
