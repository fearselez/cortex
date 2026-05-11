/**
 * CORTEX — Ідеї Page
 * Записуєш ідеї, автоматично ставиться дата і час, можна редагувати.
 */
import { getAllIdeas, addIdea, updateIdea, deleteIdea } from '../db.js';
import { showToast } from '../utils.js';
import { createPanel, closePanel, createFab } from '../panel.js';

function formatDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const date = d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  return `${date} ${time}`;
}

export async function renderIdeas() {
  const ideas = await getAllIdeas();

  const ideaCard = (idea) => `
    <div class="card idea-card" id="idea-${idea.id}">
      <div class="flex flex-between items-center">
        <div class="text-xs text-muted">📅 ${formatDateTime(idea.createdAt)}</div>
        <div class="flex gap-sm" style="flex-shrink:0;">
          <button class="del-btn" onclick="event.stopPropagation(); window.__editIdea(${idea.id})" style="color:var(--t2)">✏️</button>
          <button class="del-btn" onclick="event.stopPropagation(); window.__deleteIdea(${idea.id})">🗑</button>
        </div>
      </div>
      <div class="text-sm mt-sm" style="white-space:pre-line;line-height:1.6;">${idea.text}</div>
      ${idea.updatedAt && idea.updatedAt !== idea.createdAt ? `
        <div class="text-xs text-dim mt-sm">✏️ Оновлено: ${formatDateTime(idea.updatedAt)}</div>
      ` : ''}
    </div>
  `;

  setTimeout(() => createFab(() => window.__openAddIdea()), 50);

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">💡 Ідеї</h2>
        <div class="badge badge--accent">${ideas.length}</div>
      </div>
      <p class="text-sm text-muted">Записуй все що приходить в голову. Дата і час ставляться автоматично.</p>

      ${ideas.length > 0 ? `<div class="stack--sm">${ideas.map(ideaCard).join('')}</div>` : `
        <div class="empty">
          <div class="empty__icon">💡</div>
          <div class="empty__text">Поки порожньо.<br/>Запиши свою першу ідею!</div>
        </div>
      `}
    </div>
  `;
}

window.__openAddIdea = function() {
  createPanel('add-idea', '💡 Нова ідея', `
    <textarea class="input" id="idea-text" placeholder="Опиши свою ідею..." style="min-height:150px;line-height:1.6;font-size:1rem;"></textarea>
    <button class="btn btn--primary" onclick="window.__addIdea()">+ Записати ідею</button>
  `);
};

window.__addIdea = async function() {
  const text = document.getElementById('idea-text')?.value?.trim();
  if (!text) { showToast('Напиши ідею!'); return; }
  await addIdea({ text });
  showToast('Ідею записано! 💡');
  closePanel('add-idea');
  await rerender();
};

window.__editIdea = async function(id) {
  const { getAllIdeas } = await import('../db.js');
  const ideas = await getAllIdeas();
  const idea = ideas.find(x => x.id === id);
  if (!idea) return;

  createPanel('edit-idea', '✏️ Редагувати ідею', `
    <textarea class="input" id="edit-idea-text" style="min-height:150px;line-height:1.6;font-size:1rem;">${idea.text}</textarea>
    <button class="btn btn--primary" onclick="window.__saveEditIdea(${id})">💾 Зберегти</button>
  `);
};

window.__saveEditIdea = async function(id) {
  const text = document.getElementById('edit-idea-text')?.value?.trim();
  if (!text) { showToast('Напиши ідею!'); return; }
  await updateIdea(id, { text });
  showToast('Ідею оновлено! ✏️');
  closePanel('edit-idea');
  await rerender();
};

window.__deleteIdea = async function(id) {
  await deleteIdea(id);
  showToast('Ідею видалено');
  await rerender();
};

async function rerender() {
  const { renderIdeas } = await import('./ideas.js');
  document.getElementById('app').innerHTML = await renderIdeas();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/ideas' } }));
}
