/**
 * CORTEX v2 — Goals Page
 * Загальні цілі + Цілі на день (з архівом виконаних)
 */
import { getGoals, addGoal, updateGoal, deleteGoal, today } from '../db.js';
import { showToast } from '../utils.js';
import { createPanel, closePanel, createFab } from '../panel.js';

let currentGoalTab = 'general'; // general | daily

export async function renderGoals() {
  const allGoals = await getGoals();

  // Treat undefined/null goalType as 'general'
  const general = allGoals.filter(g => (g.goalType || 'general') === 'general');
  const daily = allGoals.filter(g => g.goalType === 'daily');

  const generalActive = general.filter(g => !g.completed);
  const generalDone = general.filter(g => g.completed);

  const dailyActive = daily.filter(g => !g.completed);
  const dailyArchived = daily.filter(g => g.completed);

  const goalCard = (g) => `
    <div class="card goal-card" id="goal-${g.id}">
      <div class="goal-card__header">
        <div>
          <div class="text-base font-bold">${g.completed ? '✅ ' : '🎯 '}${g.title}</div>
          ${g.deadline ? `<div class="text-xs text-muted mt-sm">Дедлайн: ${g.deadline}</div>` : ''}
          ${g.goalType === 'daily' && g.createdAt ? `<div class="text-xs text-dim mt-sm">📅 ${g.createdAt.split('T')[0]}</div>` : ''}
        </div>
        <div class="flex gap-sm">
          ${!g.completed ? `<button class="btn btn--ghost btn--sm" onclick="window.__completeGoal(${g.id})" style="width:auto;padding:8px 12px;">✓</button>` : ''}
          ${g.goalType === 'daily' && !g.completed ? `<button class="btn btn--ghost btn--sm" onclick="window.__failGoal(${g.id})" style="width:auto;padding:8px 12px;color:var(--danger);">✗</button>` : ''}
          <button class="del-btn" onclick="window.__deleteGoal(${g.id})">🗑</button>
        </div>
      </div>
      ${g.description ? `<div class="text-sm text-muted mt-sm">${g.description}</div>` : ''}
      ${g.progress > 0 && (g.goalType || 'general') === 'general' ? `
        <div class="goal-card__progress mt-sm">
          <div class="flex flex-between items-center mb-sm">
            <span class="text-xs text-muted">Прогрес</span>
            <span class="text-xs font-bold text-accent">${g.progress}%</span>
          </div>
          <div class="progress"><div class="progress__fill" style="width:${g.progress}%"></div></div>
        </div>
      ` : ''}
      ${!g.completed && (g.goalType || 'general') === 'general' && g.progress < 100 ? `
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
        <div class="badge badge--accent">${generalActive.length + dailyActive.length} активних</div>
      </div>

      <div class="tabs" id="goals-tabs">
        <button class="tab ${currentGoalTab === 'general' ? 'tab--active' : ''}" data-tab="general" onclick="window.__goalTab('general')">🎯 Загальні</button>
        <button class="tab ${currentGoalTab === 'daily' ? 'tab--active' : ''}" data-tab="daily" onclick="window.__goalTab('daily')">📅 На день</button>
      </div>

      <!-- General Goals -->
      <div id="goals-tab-general" style="${currentGoalTab !== 'general' ? 'display:none' : ''}">
        ${generalActive.length > 0 ? `<div class="stack--sm">${generalActive.map(goalCard).join('')}</div>` : `
          <div class="empty"><div class="empty__icon">🎯</div><div class="empty__text">Запиши чого хочеш досягти.<br/>Конкретно. Вимірювано. З дедлайном.</div></div>
        `}
        ${generalDone.length > 0 ? `
          <div class="mt-lg">
            <div class="text-sm font-bold text-success mb-sm">✅ Досягнуті (${generalDone.length})</div>
            <div class="stack--sm">${generalDone.map(goalCard).join('')}</div>
          </div>
        ` : ''}
      </div>

      <!-- Daily Goals -->
      <div id="goals-tab-daily" style="${currentGoalTab !== 'daily' ? 'display:none' : ''}">
        ${dailyActive.length > 0 ? `<div class="stack--sm">${dailyActive.map(goalCard).join('')}</div>` : `
          <div class="empty"><div class="empty__icon">📅</div><div class="empty__text">Додай цілі на сьогодні.<br/>Відміч як виконану або не виконану — вони підуть в архів.</div></div>
        `}
        ${dailyArchived.length > 0 ? `
          <div class="mt-lg">
            <div class="text-sm font-bold text-muted mb-sm" onclick="window.__toggleDailyArchive()" style="cursor:pointer">
              📦 Архів (${dailyArchived.length}) ▾
            </div>
            <div class="stack--sm" id="daily-archive-list" style="display:none">
              ${dailyArchived.map(goalCard).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

window.__goalTab = function(tab) {
  currentGoalTab = tab;
  document.querySelectorAll('#goals-tabs .tab').forEach(t => t.classList.toggle('tab--active', t.dataset.tab === tab));
  document.getElementById('goals-tab-general').style.display = tab === 'general' ? '' : 'none';
  document.getElementById('goals-tab-daily').style.display = tab === 'daily' ? '' : 'none';
};

window.__toggleDailyArchive = function() {
  const list = document.getElementById('daily-archive-list');
  if (list) list.style.display = list.style.display === 'none' ? '' : 'none';
};

window.__openAddGoal = function() {
  const isDaily = currentGoalTab === 'daily';
  createPanel('add-goal', '➕ Нова ціль', `
    <div>
      <label class="input-label">Тип цілі</label>
      <div class="option-group" id="goal-type-group">
        <button class="option-btn ${!isDaily ? 'option-btn--selected' : ''}" data-val="general" onclick="window.__selectGoalType(this)">🎯 Загальна</button>
        <button class="option-btn ${isDaily ? 'option-btn--selected' : ''}" data-val="daily" onclick="window.__selectGoalType(this)">📅 На день</button>
      </div>
    </div>
    <input type="text" class="input" id="goal-title" placeholder="Назва цілі" />
    <textarea class="input" id="goal-desc" placeholder="Опис: чому це важливо, як досягти"></textarea>
    <input type="date" class="input" id="goal-deadline" />
    <button class="btn btn--primary" onclick="window.__addGoal()">+ Додати ціль</button>
  `);
};

window.__selectGoalType = function(btn) {
  document.querySelectorAll('#goal-type-group .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__addGoal = async function() {
  const title = document.getElementById('goal-title')?.value?.trim();
  if (!title) { showToast('Введи назву цілі!'); return; }
  const goalType = document.querySelector('#goal-type-group .option-btn--selected')?.dataset?.val || 'general';
  await addGoal({
    title,
    description: document.getElementById('goal-desc')?.value?.trim() || '',
    deadline: goalType === 'daily' ? today() : (document.getElementById('goal-deadline')?.value || ''),
    goalType
  });
  showToast(goalType === 'daily' ? 'Ціль на день додано! 📅' : 'Ціль додано! 🎯');
  closePanel('add-goal');
  await rerender();
};

window.__completeGoal = async function(id) {
  await updateGoal(id, { completed: 1, progress: 100 });
  showToast('Ціль досягнута! 🏆');
  await rerender();
};

window.__failGoal = async function(id) {
  await updateGoal(id, { completed: 1, progress: 0 });
  showToast('Ціль не виконана. Спробуй завтра 💪');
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
