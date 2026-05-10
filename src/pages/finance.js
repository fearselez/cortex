/**
 * CORTEX — Financial Tracker Page
 */
import { getAllSettings, getTotalIncome, addIncome, daysUntilDeadline, db } from '../db.js';
import { formatUSD, showToast } from '../utils.js';

export async function renderFinance() {
  const s = await getAllSettings();
  const totalEarned = await getTotalIncome();
  const days = daysUntilDeadline(s.deadline);
  const progressPct = Math.min(100, (totalEarned / s.rentGoal * 100)).toFixed(1);
  const remaining = Math.max(0, s.rentGoal - totalEarned);
  const dailyNeeded = days > 0 ? (remaining / days).toFixed(0) : 0;

  // Recent entries
  const entries = await db.income.orderBy('id').reverse().limit(10).toArray();

  const entriesHtml = entries.length > 0
    ? entries.map(e => `
        <div class="card flex flex-between items-center" style="padding:12px 16px;">
          <div>
            <div class="text-sm font-bold">${e.category || 'інше'}</div>
            <div class="text-xs text-muted">${e.date}${e.note ? ' · ' + e.note : ''}</div>
          </div>
          <div class="text-md font-bold text-success">+${formatUSD(e.amount)}</div>
        </div>
      `).join('')
    : '<div class="text-sm text-muted text-center" style="padding:24px;">Записів поки немає. Додай перший дохід!</div>';

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">💰 Фінанси</h2>

      <!-- Hero -->
      <div class="card card--glass">
        <div class="finance-hero">
          <div class="finance-hero__amount text-success">${formatUSD(totalEarned)}</div>
          <div class="finance-hero__of">з ${formatUSD(s.rentGoal)}</div>
        </div>
        <div class="progress" style="height:10px;">
          <div class="progress__fill ${progressPct >= 100 ? 'progress__fill--success' : ''}" style="width:${Math.min(progressPct,100)}%"></div>
        </div>
        <div class="flex flex-between mt-sm">
          <span class="text-xs text-muted">${progressPct}% досягнуто</span>
          <span class="text-xs text-warning font-bold">${formatUSD(remaining)} залишилось</span>
        </div>
      </div>

      <!-- Key Metrics -->
      <div class="stat-grid">
        <div class="card stat-card">
          <div class="stat-card__value text-warning">${formatUSD(dailyNeeded)}</div>
          <div class="stat-card__label">Потрібно / день</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value text-danger">${days}</div>
          <div class="stat-card__label">Днів залишилось</div>
        </div>
      </div>

      <!-- Add Income -->
      <div class="card card--glass stack--sm">
        <div class="text-sm font-bold mb-sm">➕ Додати дохід</div>
        <input type="number" class="input" id="income-amount" placeholder="Сума ($)" min="0" />
        <select class="input" id="income-category">
          <option value="фріланс">💻 Фріланс</option>
          <option value="продажі">🛍 Продажі</option>
          <option value="послуги">🔧 Послуги</option>
          <option value="спринт">⚡ Зі спринту</option>
          <option value="інше">📦 Інше</option>
        </select>
        <input type="text" class="input" id="income-note" placeholder="Коментар (необов'язково)" />
        <button class="btn btn--primary" onclick="window.__addIncome()" id="btn-add-income">
          💾 Додати
        </button>
      </div>

      <!-- Recent Entries -->
      <div>
        <div class="text-sm font-bold mb-sm">Останні записи</div>
        <div class="stack--sm">
          ${entriesHtml}
        </div>
      </div>
    </div>
  `;
}

window.__addIncome = async function() {
  const amount = parseFloat(document.getElementById('income-amount')?.value);
  if (!amount || amount <= 0) {
    showToast('Введи суму!');
    return;
  }
  const category = document.getElementById('income-category')?.value || 'інше';
  const note = document.getElementById('income-note')?.value?.trim() || '';

  await addIncome({ amount, category, note });
  showToast(`+${formatUSD(amount)} додано! 💰`, 'xp');

  // Re-render
  const { renderFinance } = await import('./finance.js');
  document.getElementById('app').innerHTML = await renderFinance();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/finance' } }));
};
