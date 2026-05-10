/**
 * CORTEX v2 — Training Page
 */
import { getExercises, addExercise, deleteExercise } from '../db.js';
import { showToast } from '../utils.js';
import { createPanel, closePanel, createFab } from '../panel.js';

const CATEGORIES = ['груди', 'спина', 'ноги', 'плечі', 'руки', 'прес', 'кардіо', 'розтяжка', 'загальне'];

export async function renderTraining() {
  const exercises = await getExercises();
  const grouped = {};
  exercises.forEach(e => { if (!grouped[e.category]) grouped[e.category] = []; grouped[e.category].push(e); });
  const cats = Object.keys(grouped);

  const exercisesHtml = cats.length > 0
    ? cats.map(cat => `
        <div class="mt-md">
          <div class="text-sm font-bold text-accent mb-sm">${cat.toUpperCase()}</div>
          <div class="stack--sm">
            ${grouped[cat].map(e => `
              <div class="card exercise-card" id="ex-${e.id}">
                <div class="exercise-card__header">
                  <div class="text-base font-bold">${e.name}</div>
                  <button class="del-btn" onclick="window.__deleteExercise(${e.id})">🗑</button>
                </div>
                ${e.description ? `<div class="text-sm text-muted">${e.description}</div>` : ''}
                <div class="exercise-card__meta">
                  ${e.sets ? `<span class="badge badge--accent">${e.sets} підходів</span>` : ''}
                  ${e.reps ? `<span class="badge badge--cyan">${e.reps} повторень</span>` : ''}
                </div>
                ${e.videoUrl ? `<div class="exercise-card__video">${getVideoEmbed(e.videoUrl)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')
    : `<div class="empty"><div class="empty__icon">💪</div><div class="empty__text">Додай свої вправи.<br/>Опис, підходи, посилання на відео.</div></div>`;

  setTimeout(() => createFab(() => window.__openAddExercise()), 50);

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">💪 Тренування</h2>
        <div class="badge badge--accent">${exercises.length} вправ</div>
      </div>
      ${exercisesHtml}
    </div>
  `;
}

function getVideoEmbed(url) {
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `<div class="video-embed"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" allowfullscreen loading="lazy"></iframe></div>`;
  return `<a href="${url}" target="_blank" rel="noopener">▶️ Дивитись відео техніки</a>`;
}

window.__openAddExercise = function() {
  createPanel('add-exercise', '➕ Нова вправа', `
    <input type="text" class="input" id="ex-name" placeholder="Назва вправи" />
    <select class="input" id="ex-category">
      ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
    </select>
    <textarea class="input" id="ex-desc" placeholder="Опис / техніка виконання"></textarea>
    <div class="flex gap-sm">
      <input type="text" class="input" id="ex-sets" placeholder="Підходи (4)" style="flex:1" />
      <input type="text" class="input" id="ex-reps" placeholder="Повтори (12)" style="flex:1" />
    </div>
    <input type="url" class="input" id="ex-video" placeholder="Посилання на відео (YouTube)" />
    <button class="btn btn--primary" onclick="window.__addExercise()">+ Додати вправу</button>
  `);
};

window.__addExercise = async function() {
  const name = document.getElementById('ex-name')?.value?.trim();
  if (!name) { showToast('Введи назву вправи!'); return; }
  await addExercise({
    name,
    category: document.getElementById('ex-category')?.value || 'загальне',
    description: document.getElementById('ex-desc')?.value?.trim() || '',
    sets: document.getElementById('ex-sets')?.value?.trim() || '',
    reps: document.getElementById('ex-reps')?.value?.trim() || '',
    videoUrl: document.getElementById('ex-video')?.value?.trim() || ''
  });
  showToast('Вправу додано! 💪');
  closePanel('add-exercise');
  await rerender();
};

window.__deleteExercise = async function(id) {
  await deleteExercise(id);
  showToast('Вправу видалено');
  await rerender();
};

async function rerender() {
  const { renderTraining } = await import('./training.js');
  document.getElementById('app').innerHTML = await renderTraining();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/training' } }));
}
