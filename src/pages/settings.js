/**
 * CORTEX — Settings / Onboarding Page
 */
import { getSetting, setSetting, getAllSettings } from '../db.js';
import { showToast, formatUSD } from '../utils.js';

export async function renderSettings() {
  const s = await getAllSettings();

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">⚙️ Налаштування</h2>

      <div class="card card--glass stack--sm">
        <div class="stack--sm">
          <label class="input-label">Твоє ім'я</label>
          <input type="text" class="input" id="set-name" value="${s.name || ''}" placeholder="Як тебе звати?" />
        </div>

        <div class="stack--sm">
          <label class="input-label">Ціль оренди ($)</label>
          <input type="number" class="input" id="set-rent" value="${s.rentGoal}" min="0" />
        </div>

        <div class="stack--sm">
          <label class="input-label">Щоденні витрати ($)</label>
          <input type="number" class="input" id="set-burn" value="${s.dailyBurn}" min="0" />
        </div>

        <div class="stack--sm">
          <label class="input-label">Дедлайн (дата з'їзду)</label>
          <input type="date" class="input" id="set-deadline" value="${s.deadline}" />
        </div>

        <div class="stack--sm">
          <label class="input-label">Тривалість спринту (хвилин)</label>
          <div class="option-group" id="set-sprint-duration">
            ${[15, 25, 35, 45].map(d => `
              <button class="option-btn ${s.sprintDuration === d ? 'option-btn--selected' : ''}" data-val="${d}" onclick="window.__selectDuration(this)">
                ${d}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <button class="btn btn--primary btn--lg" onclick="window.__saveSettings()" id="btn-save-settings">
        💾 Зберегти
      </button>

      <div class="card" style="margin-top:auto;">
        <div class="text-xs text-muted text-center">
          CORTEX v1.0 — Твій зовнішній префронтальний кортекс<br/>
          Всі дані зберігаються локально на пристрої.
        </div>
      </div>
    </div>
  `;
}

export async function renderOnboarding() {
  return `
    <div class="onboard">
      <div class="onboard__step stack" id="onboard-step-1">
        <div class="onboard__emoji">🧠</div>
        <div class="onboard__title">CORTEX</div>
        <div class="onboard__desc">
          Твій зовнішній префронтальний кортекс.<br/>
          Не ще один планер. Інструмент виживання.
        </div>

        <div class="stack--sm">
          <label class="input-label">Як тебе звати?</label>
          <input type="text" class="input" id="ob-name" placeholder="Ім'я" />
        </div>

        <button class="btn btn--primary btn--lg" onclick="window.__onboardNext(1)" id="btn-onboard-1">
          Далі →
        </button>
      </div>
    </div>
  `;
}

// Onboarding flow
window.__onboardNext = async function(step) {
  const container = document.querySelector('.onboard');

  if (step === 1) {
    const name = document.getElementById('ob-name')?.value?.trim();
    if (name) await setSetting('name', name);

    container.innerHTML = `
      <div class="onboard__step stack" id="onboard-step-2">
        <div class="onboard__emoji">💰</div>
        <div class="onboard__title">Скільки потрібно на оренду?</div>
        <div class="onboard__desc">
          Ця цифра буде твоїм орієнтиром. Кожен спринт — крок до неї.
        </div>

        <input type="number" class="input" id="ob-rent" value="5000" placeholder="Сума в $" min="0" />

        <button class="btn btn--primary btn--lg" onclick="window.__onboardNext(2)" id="btn-onboard-2">
          Далі →
        </button>
      </div>
    `;
  }

  if (step === 2) {
    const rent = parseFloat(document.getElementById('ob-rent')?.value) || 5000;
    await setSetting('rentGoal', rent);

    container.innerHTML = `
      <div class="onboard__step stack" id="onboard-step-3">
        <div class="onboard__emoji">📋</div>
        <div class="onboard__title">Твоє перше правило</div>
        <div class="onboard__desc">
          Одне правило, яке ти будеш дотримуватись щодня. Прийми рішення зараз — і не витрачай енергію потім.
        </div>

        <input type="text" class="input" id="ob-rule" placeholder='Наприклад: "Перший спринт до 09:00"' />

        <button class="btn btn--primary btn--lg" onclick="window.__onboardNext(3)" id="btn-onboard-3">
          🚀 Почати
        </button>
      </div>
    `;
  }

  if (step === 3) {
    const ruleText = document.getElementById('ob-rule')?.value?.trim();
    if (ruleText) {
      const { addRule } = await import('../db.js');
      await addRule(ruleText);
    }

    await setSetting('onboardingDone', true);
    showToast('Ласкаво просимо до CORTEX! 🧠');
    location.hash = '/';
    // Force full re-render
    location.reload();
  }
};

window.__selectDuration = function(btn) {
  document.querySelectorAll('#set-sprint-duration .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__saveSettings = async function() {
  const name = document.getElementById('set-name')?.value?.trim() || '';
  const rent = parseFloat(document.getElementById('set-rent')?.value) || 5000;
  const burn = parseFloat(document.getElementById('set-burn')?.value) || 20;
  const deadline = document.getElementById('set-deadline')?.value || '';
  const durationBtn = document.querySelector('#set-sprint-duration .option-btn--selected');
  const duration = parseInt(durationBtn?.dataset?.val) || 25;

  await setSetting('name', name);
  await setSetting('rentGoal', rent);
  await setSetting('dailyBurn', burn);
  if (deadline) await setSetting('deadline', deadline);
  await setSetting('sprintDuration', duration);

  showToast('Налаштування збережено! ⚙️');
};
