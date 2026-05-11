/**
 * CORTEX — Sprint Engine Page
 * Pre-Sprint → Timer → Post-Sprint flow
 */
import { addSprint, getSetting, addXp, today } from '../db.js';
import { showToast, formatTime, vibrate } from '../utils.js';

let timerInterval = null;
let wakeLock = null;
let sprintState = 'pre'; // pre | running | paused | post
let secondsLeft = 0;
let totalSeconds = 0;
let sprintStartTime = 0;
let currentSprintData = {};

export async function renderSprint() {
  const duration = await getSetting('sprintDuration');
  const totalSec = duration * 60;

  if (sprintState === 'running') {
    return renderTimer();
  }

  if (sprintState === 'post') {
    return renderPostSprint();
  }

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">⚡ Новий спринт</h2>
      <p class="text-sm text-muted">Відповідай чесно. Чим конкретніше — тим продуктивніше.</p>

      <div class="stack--sm">
        <label class="input-label">Що конкретно ти зробиш?</label>
        <input type="text" class="input" id="sprint-task" placeholder="Наприклад: написати 3 повідомлення клієнтам" />
      </div>

      <div class="stack--sm">
        <label class="input-label">Як дізнаєшся що закінчив? (критерій done)</label>
        <input type="text" class="input" id="sprint-done-criteria" placeholder="Наприклад: 3 повідомлення відправлено" />
      </div>

      <div class="stack--sm">
        <label class="input-label">Тип спринту</label>
        <div class="option-group" id="sprint-type-group">
          <button class="option-btn option-btn--selected" data-type="regular" onclick="window.__selectSprintType(this)">
            ⚡ Звичайний<br/><span class="text-xs text-muted">${duration} хв</span>
          </button>
          <button class="option-btn" data-type="frog" onclick="window.__selectSprintType(this)">
            🐸 Жаба<br/><span class="text-xs text-muted">Найскладніше</span>
          </button>
          <button class="option-btn" data-type="icecream" onclick="window.__selectSprintType(this)">
            🍦 Легке<br/><span class="text-xs text-muted">Для розгону</span>
          </button>
        </div>
      </div>

      <button class="btn btn--primary btn--lg" onclick="window.__startSprint()" id="btn-launch-sprint">
        🚀 Запустити спринт
      </button>

      <button class="btn btn--ghost" onclick="location.hash='/sprint-history'">
        📊 Історія спринтів
      </button>

      <button class="btn btn--ghost" onclick="location.hash='/'">
        ← Назад
      </button>
    </div>
  `;
}

function renderTimer() {
  const pct = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds * 100) : 0;
  const circumference = 2 * Math.PI * 108;
  const dashOffset = circumference - (pct / 100) * circumference;

  return `
    <div class="page" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:80vh;">
      <div class="text-sm text-muted mb-md">${currentSprintData.type === 'frog' ? '🐸 ЖАБА' : currentSprintData.type === 'icecream' ? '🍦 ЛЕГКИЙ' : '⚡ СПРИНТ'}</div>

      <div class="timer__ring">
        <svg viewBox="0 0 240 240">
          <defs>
            <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#6c5ce7"/>
              <stop offset="100%" style="stop-color:#a29bfe"/>
            </linearGradient>
          </defs>
          <circle class="timer__ring-bg" cx="120" cy="120" r="108" />
          <circle class="timer__ring-progress" cx="120" cy="120" r="108"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${dashOffset}"
            id="timer-ring-progress" />
        </svg>
        <div class="timer__center">
          <div class="timer__display" id="timer-display">${formatTime(secondsLeft)}</div>
        </div>
      </div>

      <div class="text-sm text-muted mb-md" id="sprint-task-display" style="max-width:280px;text-align:center;">
        ${currentSprintData.task || ''}
      </div>

      <div class="stack" style="width:100%;max-width:320px;">
        <button class="btn btn--danger btn--lg" onclick="window.__stopSprint()" id="btn-stop-sprint">
          ⏹ Зупинити
        </button>
      </div>
    </div>
  `;
}

function renderPostSprint() {
  const actualMin = Math.round((Date.now() - sprintStartTime) / 60000);

  return `
    <div class="page stack">
      <div class="text-center">
        <div style="font-size:3rem;">✅</div>
        <h2 class="text-lg font-bold mt-sm">Спринт завершено!</h2>
        <p class="text-sm text-muted">${actualMin} хвилин роботи</p>
      </div>

      <div class="stack--sm">
        <label class="input-label">Що вдалось зробити?</label>
        <textarea class="input" id="post-sprint-result" placeholder="Коротко опиши результат..."></textarea>
      </div>

      <div class="stack--sm">
        <label class="input-label">Скільки це принесло? ($)</label>
        <input type="number" class="input" id="post-sprint-earnings" placeholder="0" min="0" />
      </div>

      <button class="btn btn--primary btn--lg" onclick="window.__saveSprint()" id="btn-save-sprint">
        💾 Зберегти (+${currentSprintData.type === 'frog' ? 50 : 25} XP)
      </button>
    </div>
  `;
}

// --- Handlers (exposed to window) ---

window.__selectSprintType = function(btn) {
  document.querySelectorAll('#sprint-type-group .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__startSprint = async function() {
  const task = document.getElementById('sprint-task')?.value?.trim();
  if (!task) {
    showToast('Напиши що будеш робити!', '');
    vibrate(100);
    return;
  }

  const doneCriteria = document.getElementById('sprint-done-criteria')?.value?.trim() || '';
  const typeBtn = document.querySelector('#sprint-type-group .option-btn--selected');
  const type = typeBtn?.dataset?.type || 'regular';
  const duration = await getSetting('sprintDuration');

  currentSprintData = { task, doneCriteria, type };
  totalSeconds = type === 'icecream' ? 15 * 60 : duration * 60;
  secondsLeft = totalSeconds;
  sprintStartTime = Date.now();
  sprintState = 'running';

  // Request Wake Lock
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
    }
  } catch (e) { /* Wake Lock not available */ }

  // Re-render with timer
  document.getElementById('app').innerHTML = renderTimer();

  // Start countdown
  timerInterval = setInterval(() => {
    secondsLeft--;

    // 5-min pulse
    if (secondsLeft > 0 && secondsLeft % 300 === 0) {
      vibrate([100, 50, 100]);
    }

    const display = document.getElementById('timer-display');
    const ring = document.getElementById('timer-ring-progress');

    if (display) display.textContent = formatTime(secondsLeft);

    if (ring) {
      const circumference = 2 * Math.PI * 108;
      const pct = (totalSeconds - secondsLeft) / totalSeconds * 100;
      ring.setAttribute('stroke-dashoffset', circumference - (pct / 100) * circumference);
    }

    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      vibrate([200, 100, 200, 100, 300]);
      sprintState = 'post';
      releaseWakeLock();
      document.getElementById('app').innerHTML = renderPostSprint();
      window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/sprint' } }));
    }
  }, 1000);
};

window.__stopSprint = function() {
  clearInterval(timerInterval);
  vibrate(200);
  sprintState = 'post';
  releaseWakeLock();
  document.getElementById('app').innerHTML = renderPostSprint();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/sprint' } }));
};

window.__saveSprint = async function() {
  const result = document.getElementById('post-sprint-result')?.value?.trim() || '';
  const earnings = parseFloat(document.getElementById('post-sprint-earnings')?.value) || 0;
  const actualMin = Math.round((Date.now() - sprintStartTime) / 60000);
  const xp = currentSprintData.type === 'frog' ? 50 : 25;

  await addSprint({
    date: today(),
    type: currentSprintData.type,
    task: currentSprintData.task + (result ? ' → ' + result : ''),
    plannedMin: Math.round(totalSeconds / 60),
    actualMin,
    completed: true,
    earnings,
    xp
  });

  const newXp = await addXp(xp);
  sprintState = 'pre';
  currentSprintData = {};

  showToast(`+${xp} XP! Спринт збережено ⚡`, 'xp');

  if (earnings > 0) {
    const { addIncome } = await import('../db.js');
    await addIncome({ amount: earnings, category: 'спринт', note: currentSprintData.task || '' });
  }

  location.hash = '/';
};

function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

// Clean up on page leave
window.addEventListener('hashchange', () => {
  if (sprintState !== 'running') {
    clearInterval(timerInterval);
  }
});
