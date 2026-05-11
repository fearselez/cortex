/**
 * CORTEX — Sprint History Page
 * Перегляд записів минулих спринтів
 */
import { getAllSprints } from '../db.js';
import { formatUSD } from '../utils.js';

let historyFilter = 'all'; // all | regular | frog | icecream

export async function renderSprintHistory() {
  const sprints = await getAllSprints();

  const filtered = historyFilter === 'all'
    ? sprints
    : sprints.filter(s => s.type === historyFilter);

  // Group by date
  const grouped = {};
  filtered.forEach(s => {
    const d = s.date || 'Невідома дата';
    if (!grouped[d]) grouped[d] = [];
    grouped[d].push(s);
  });
  const dates = Object.keys(grouped);

  // Stats
  const totalSprints = sprints.length;
  const totalMinutes = sprints.reduce((s, sp) => s + (sp.actualMin || 0), 0);
  const totalEarnings = sprints.reduce((s, sp) => s + (sp.earnings || 0), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const typeIcons = { regular: '⚡', frog: '🐸', icecream: '🍦' };
  const typeNames = { regular: 'Звичайний', frog: 'Жаба', icecream: 'Легкий' };

  const sprintItem = (sp) => `
    <div class="card" style="padding:12px 16px;">
      <div class="flex flex-between items-center">
        <div style="flex:1;min-width:0">
          <div class="flex items-center gap-sm">
            <span class="text-sm">${typeIcons[sp.type] || '⚡'}</span>
            <span class="text-sm font-bold" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${sp.task || 'Без опису'}</span>
          </div>
          <div class="text-xs text-muted mt-sm">
            ${sp.actualMin || sp.plannedMin || '?'} хв${sp.earnings ? ' · ' + formatUSD(sp.earnings) : ''}
          </div>
        </div>
        <div class="badge ${sp.completed ? 'badge--success' : 'badge--warn'}" style="flex-shrink:0;">
          ${sp.completed ? '✅' : '⏸'}
        </div>
      </div>
    </div>
  `;

  const groupedHtml = dates.length > 0
    ? dates.map(date => `
        <div class="mt-md">
          <div class="text-xs font-bold text-accent mb-sm">📅 ${date} (${grouped[date].length})</div>
          <div class="stack--sm">
            ${grouped[date].map(sprintItem).join('')}
          </div>
        </div>
      `).join('')
    : `<div class="empty"><div class="empty__icon">⚡</div><div class="empty__text">${historyFilter !== 'all' ? 'Немає спринтів цього типу.' : 'Ще немає жодного спринту.<br/>Почни перший!'}</div></div>`;

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">📊 Історія спринтів</h2>
        <div class="badge badge--accent">${totalSprints} всього</div>
      </div>

      <!-- Stats -->
      <div class="stat-grid">
        <div class="card stat-card">
          <div class="stat-card__value text-accent">${totalSprints}</div>
          <div class="stat-card__label">Спринтів</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value text-cyan">${totalHours}г</div>
          <div class="stat-card__label">Годин роботи</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value text-success">${formatUSD(totalEarnings)}</div>
          <div class="stat-card__label">Зароблено</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value text-warn">${totalSprints > 0 ? formatUSD(totalEarnings / totalSprints) : '$0'}</div>
          <div class="stat-card__label">$ / спринт</div>
        </div>
      </div>

      <!-- Filter -->
      <div class="tabs" id="history-filter">
        <button class="tab ${historyFilter === 'all' ? 'tab--active' : ''}" data-filter="all" onclick="window.__filterHistory('all')">Всі</button>
        <button class="tab ${historyFilter === 'regular' ? 'tab--active' : ''}" data-filter="regular" onclick="window.__filterHistory('regular')">⚡ Звичайні</button>
        <button class="tab ${historyFilter === 'frog' ? 'tab--active' : ''}" data-filter="frog" onclick="window.__filterHistory('frog')">🐸 Жаби</button>
        <button class="tab ${historyFilter === 'icecream' ? 'tab--active' : ''}" data-filter="icecream" onclick="window.__filterHistory('icecream')">🍦 Легкі</button>
      </div>

      <!-- Sprint List -->
      ${groupedHtml}

      <button class="btn btn--ghost" onclick="location.hash='/sprint'" style="margin-top:16px">
        ⚡ Новий спринт
      </button>
    </div>
  `;
}

window.__filterHistory = async function(filter) {
  historyFilter = filter;
  const { renderSprintHistory } = await import('./sprint-history.js');
  document.getElementById('app').innerHTML = await renderSprintHistory();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/sprint-history' } }));
};
