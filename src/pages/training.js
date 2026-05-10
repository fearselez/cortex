/**
 * CORTEX v2 — Training Page
 * Exercises with descriptions, sets/reps, video links
 */
import { getExercises, addExercise, deleteExercise, db } from '../db.js';
import { showToast } from '../utils.js';

const CATEGORIES = ['груди', 'спина', 'ноги', 'плечі', 'руки', 'прес', 'кардіо', 'розтяжка', 'загальне'];

export async function renderTraining() {
  const exercises = await getExercises();

  // Group by category
  const grouped = {};
  exercises.forEach(e => {
    if (!grouped[e.category]) grouped[e.category] = [];
    grouped[e.category].push(e);
  });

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
                ${e.videoUrl ? `
                  <div class="exercise-card__video">
                    ${getVideoEmbed(e.videoUrl)}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')
    : `<div class="empty"><div class="empty__icon">💪</div><div class="empty__text">Додай свої вправи.<br/>Опис, підходи, посилання на відео.</div></div>`;

  return `
    <div class="page stack">
      <div class="section-header">
        <h2 class="text-lg font-bold">💪 Тренування</h2>
        <div class="badge badge--accent">${exercises.length} вправ</div>
      </div>

      ${exercisesHtml}

      <!-- Add Exercise -->
      <div class="card card--glass stack--sm">
        <div class="text-sm font-bold">➕ Нова вправа</div>
        <input type="text" class="input" id="ex-name" placeholder="Назва вправи" />
        <select class="input" id="ex-category">
          ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <textarea class="input" id="ex-desc" placeholder="Опис / техніка виконання"></textarea>
        <div class="flex gap-sm">
          <input type="text" class="input" id="ex-sets" placeholder="Підходи (напр. 4)" style="flex:1" />
          <input type="text" class="input" id="ex-reps" placeholder="Повтори (напр. 12)" style="flex:1" />
        </div>
        <input type="url" class="input" id="ex-video" placeholder="Посилання на відео (YouTube, тощо)" />
        <button class="btn btn--primary" onclick="window.__addExercise()" id="btn-add-exercise">+ Додати вправу</button>
      </div>
    </div>
  `;
}

function getVideoEmbed(url) {
  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return `<div class="video-embed"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" allowfullscreen loading="lazy"></iframe></div>`;
  }
  // Fallback: link
  return `<a href="${url}" target="_blank" rel="noopener">▶️ Дивитись відео техніки</a>`;
}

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
