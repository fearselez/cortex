/**
 * CORTEX v2 — Dashboard / Schedule Page
 * "Що робити ЗАРАЗ?" — primary UX
 */
import { getScheduleBlocks, getCurrentBlock, getAllSettings, daysUntilDeadline } from '../db.js';
import { formatUSD } from '../utils.js';

export async function renderDashboard() {
  const blocks = await getScheduleBlocks();
  const s = await getAllSettings();
  const days = daysUntilDeadline(s.deadline);
  const now = new Date();
  const timeStr = now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  const { current, next } = getCurrentBlock(blocks);

  const greeting = now.getHours() < 12 ? 'Доброго ранку' : now.getHours() < 18 ? 'Доброго дня' : 'Доброго вечора';

  // Timeline
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const timelineHtml = blocks.length > 0
    ? blocks.map((b, i) => {
        const [h, m] = b.time.split(':').map(Number);
        const blockMin = h * 60 + m;
        const endMin = b.endTime ? (() => { const [eh, em] = b.endTime.split(':').map(Number); return eh * 60 + em; })() : blockMin + 60;
        const isActive = nowMin >= blockMin && nowMin < endMin;
        const isPast = nowMin >= endMin;
        return `
          <div class="card schedule-item ${isActive ? 'now-block schedule-item--active' : ''}" style="${isPast ? 'opacity:0.4;' : ''}">
            <div class="schedule-item__time">${b.time}</div>
            <div class="schedule-item__line"></div>
            <div class="schedule-item__content">
              <div class="schedule-item__title">${b.icon || '📋'} ${b.title}</div>
              ${b.description ? `<div class="schedule-item__desc">${b.description}</div>` : ''}
              ${b.endTime ? `<div class="text-xs text-dim mt-sm">${b.time} — ${b.endTime}</div>` : ''}
            </div>
          </div>
        `;
      }).join('')
    : `<div class="empty">
        <div class="empty__icon">📅</div>
        <div class="empty__text">Розпорядок порожній.<br/>Додай свій перший блок!</div>
       </div>`;

  return `
    <div class="page stack">
      <!-- Header -->
      <div>
        <div class="text-sm text-muted">${greeting}${s.name ? ', ' + s.name : ''}</div>
        <div class="flex flex-between items-center mt-sm">
          <h1 class="text-xl font-black glow-text">${timeStr}</h1>
          <div class="badge badge--danger">🔥 ${days} днів</div>
        </div>
      </div>

      <!-- Current Block -->
      ${current ? `
        <div class="card card--glow">
          <div class="flex items-center gap-sm mb-sm">
            <span class="pulse-dot"></span>
            <span class="text-sm font-bold text-cyan">Зараз</span>
            <span class="time-badge">${current.time}${current.endTime ? ' — ' + current.endTime : ''}</span>
          </div>
          <div class="text-md font-bold">${current.icon || '📋'} ${current.title}</div>
          ${current.description ? `<div class="text-sm text-muted mt-sm">${current.description}</div>` : ''}
        </div>
      ` : blocks.length > 0 ? `
        <div class="card card--glass text-center" style="padding:24px;">
          <div class="text-md">😴 Вільний час</div>
          <div class="text-sm text-muted mt-sm">${next ? `Наступне: ${next.icon || ''} ${next.title} о ${next.time}` : 'Усі блоки завершені на сьогодні'}</div>
        </div>
      ` : ''}

      <!-- Schedule Timeline -->
      <div>
        <div class="section-header">
          <h2 class="text-md font-bold">📅 Розпорядок дня</h2>
          <button class="btn btn--ghost btn--sm" onclick="location.hash='/schedule'" style="width:auto;">
            ✏️ Редагувати
          </button>
        </div>
        <div class="stack--sm">
          ${timelineHtml}
        </div>
      </div>
    </div>
  `;
}
