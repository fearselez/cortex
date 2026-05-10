/**
 * CORTEX — Rules Base Page
 */
import { getActiveRules, addRule, toggleRuleCheck, getTodayRuleChecks, db, addXp } from '../db.js';
import { showToast, vibrate } from '../utils.js';

export async function renderRules() {
  const rules = await getActiveRules();
  const checks = await getTodayRuleChecks();
  const checksMap = {};
  checks.forEach(c => { checksMap[c.ruleId] = c.status; });

  const allDone = rules.length > 0 && rules.every(r => checksMap[r.id] === 'done');
  const doneCount = rules.filter(r => checksMap[r.id] === 'done').length;

  const rulesHtml = rules.length > 0
    ? rules.map(r => {
        const status = checksMap[r.id] || 'pending';
        const boxClass = status === 'done' ? 'check-item__box--done' : status === 'failed' ? 'check-item__box--failed' : '';
        const textClass = status === 'done' ? 'check-item__text--done' : '';
        const icon = status === 'done' ? '✓' : status === 'failed' ? '✗' : '';
        return `
          <div class="card check-item" onclick="window.__cycleRule(${r.id})" id="rule-${r.id}">
            <div class="check-item__box ${boxClass}">${icon}</div>
            <div class="check-item__text ${textClass}">${r.text}</div>
            <button class="text-xs text-muted" onclick="event.stopPropagation(); window.__deleteRule(${r.id})" style="background:none;border:none;cursor:pointer;padding:8px;">🗑</button>
          </div>
        `;
      }).join('')
    : '<div class="text-sm text-muted text-center" style="padding:24px;">Додай своє перше правило!</div>';

  return `
    <div class="page stack">
      <div class="flex flex-between items-center">
        <h2 class="text-lg font-bold">📋 Правила</h2>
        <div class="badge ${allDone ? 'badge--success' : 'badge--warning'}">${doneCount}/${rules.length}</div>
      </div>

      <p class="text-sm text-muted">Рішення прийняті заздалегідь. Не витрачай willpower — просто виконуй.</p>

      <!-- Rules List -->
      <div class="stack--sm" id="rules-list">
        ${rulesHtml}
      </div>

      <!-- Add Rule -->
      <div class="card card--glass" style="margin-top:auto;">
        <div class="flex gap-sm">
          <input type="text" class="input" id="new-rule-text" placeholder="Нове правило..." style="flex:1;" />
          <button class="btn btn--primary btn--sm" onclick="window.__addRule()" style="width:auto;padding:12px 20px;" id="btn-add-rule">
            +
          </button>
        </div>
      </div>
    </div>
  `;
}

// Cycle: pending → done → failed → pending
window.__cycleRule = async function(ruleId) {
  const checks = await getTodayRuleChecks();
  const current = checks.find(c => c.ruleId === ruleId);
  const currentStatus = current?.status || 'pending';

  const next = currentStatus === 'pending' ? 'done' : currentStatus === 'done' ? 'failed' : 'pending';
  await toggleRuleCheck(ruleId, next);

  if (next === 'done') {
    vibrate(50);
  }

  // Check if all done → bonus XP
  const rules = await getActiveRules();
  const allChecks = await getTodayRuleChecks();
  const allDone = rules.length > 0 && rules.every(r => allChecks.find(c => c.ruleId === r.id && c.status === 'done'));
  if (allDone) {
    await addXp(30);
    showToast('+30 XP! Всі правила виконані! 🎯', 'xp');
  }

  // Re-render
  const { renderRules } = await import('./rules.js');
  document.getElementById('app').innerHTML = await renderRules();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/rules' } }));
};

window.__addRule = async function() {
  const text = document.getElementById('new-rule-text')?.value?.trim();
  if (!text) {
    showToast('Напиши правило!');
    return;
  }
  await addRule(text);
  showToast('Правило додано! 📋');

  const { renderRules } = await import('./rules.js');
  document.getElementById('app').innerHTML = await renderRules();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/rules' } }));
};

window.__deleteRule = async function(id) {
  await db.rules.update(id, { active: 0 });
  showToast('Правило видалено');

  const { renderRules } = await import('./rules.js');
  document.getElementById('app').innerHTML = await renderRules();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/rules' } }));
};
