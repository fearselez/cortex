/**
 * CORTEX — Body Module (Morning Check-in)
 */
import { setBodyCheck, getTodayBodyCheck, addXp } from '../db.js';
import { showToast, vibrate } from '../utils.js';

export async function renderBody() {
  const existing = await getTodayBodyCheck();

  if (existing) {
    return renderCheckedIn(existing);
  }

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">🏋️ Ранковий чекін</h2>
      <p class="text-sm text-muted">30 секунд. Чесна відповідь = правильні рекомендації на день.</p>

      <!-- Sleep -->
      <div class="stack--sm">
        <label class="input-label">Скільки спав?</label>
        <div class="option-group" id="body-sleep">
          <button class="option-btn" data-val="low" onclick="window.__selectBody(this, 'body-sleep')">
            😴<br/><span class="text-xs">&lt;5 год</span>
          </button>
          <button class="option-btn" data-val="mid" onclick="window.__selectBody(this, 'body-sleep')">
            😐<br/><span class="text-xs">5-7 год</span>
          </button>
          <button class="option-btn" data-val="high" onclick="window.__selectBody(this, 'body-sleep')">
            💪<br/><span class="text-xs">7+ год</span>
          </button>
        </div>
      </div>

      <!-- Energy -->
      <div class="stack--sm">
        <label class="input-label">Рівень енергії?</label>
        <div class="option-group" id="body-energy">
          <button class="option-btn" data-val="low" onclick="window.__selectBody(this, 'body-energy')">
            🔴<br/><span class="text-xs">Низька</span>
          </button>
          <button class="option-btn" data-val="mid" onclick="window.__selectBody(this, 'body-energy')">
            🟡<br/><span class="text-xs">Середня</span>
          </button>
          <button class="option-btn" data-val="high" onclick="window.__selectBody(this, 'body-energy')">
            🟢<br/><span class="text-xs">Висока</span>
          </button>
        </div>
      </div>

      <!-- Stress -->
      <div class="stack--sm">
        <label class="input-label">Рівень стресу?</label>
        <div class="option-group" id="body-stress">
          <button class="option-btn" data-val="high" onclick="window.__selectBody(this, 'body-stress')">
            📈<br/><span class="text-xs">Високий</span>
          </button>
          <button class="option-btn" data-val="normal" onclick="window.__selectBody(this, 'body-stress')">
            📊<br/><span class="text-xs">Нормальний</span>
          </button>
          <button class="option-btn" data-val="low" onclick="window.__selectBody(this, 'body-stress')">
            📉<br/><span class="text-xs">Низький</span>
          </button>
        </div>
      </div>

      <button class="btn btn--primary btn--lg" onclick="window.__saveBodyCheck()" id="btn-save-body">
        ✅ Зберегти чекін (+5 XP)
      </button>
    </div>
  `;
}

function renderCheckedIn(data) {
  const sleepEmoji = { low: '😴 <5 год', mid: '😐 5-7 год', high: '💪 7+ год' };
  const energyEmoji = { low: '🔴 Низька', mid: '🟡 Середня', high: '🟢 Висока' };
  const stressEmoji = { high: '📈 Високий', normal: '📊 Нормальний', low: '📉 Низький' };

  // Recommendations
  let rec = '';
  if (data.energy === 'low') {
    rec = '💡 <strong>Рекомендація:</strong> Почни з 🍦 Ice Cream спринту (15 хв легка задача). Не змушуй себе до жаби.';
  } else if (data.stress === 'high') {
    rec = '💡 <strong>Рекомендація:</strong> Зроби 3 глибокі вдихи перед спринтом. Обери конкретну, просту задачу.';
  } else if (data.energy === 'high' && data.stress !== 'high') {
    rec = '💡 <strong>Рекомендація:</strong> Ідеальний стан для 🐸 Жаби! Беись за найскладніше завдання.';
  } else {
    rec = '💡 <strong>Рекомендація:</strong> Стандартний режим. Почни з того, що вже знаєш як робити.';
  }

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">🏋️ Сьогоднішній чекін</h2>

      <div class="card card--glass stack--sm">
        <div class="flex flex-between items-center">
          <span class="text-sm">Сон</span>
          <span class="text-sm">${sleepEmoji[data.sleep] || data.sleep}</span>
        </div>
        <div class="flex flex-between items-center">
          <span class="text-sm">Енергія</span>
          <span class="text-sm">${energyEmoji[data.energy] || data.energy}</span>
        </div>
        <div class="flex flex-between items-center">
          <span class="text-sm">Стрес</span>
          <span class="text-sm">${stressEmoji[data.stress] || data.stress}</span>
        </div>
      </div>

      <div class="card card--accent" style="line-height:1.5;">
        <div class="text-sm">${rec}</div>
      </div>

      <button class="btn btn--primary btn--lg" onclick="location.hash='/sprint'">
        ⚡ Почати спринт
      </button>

      <button class="btn btn--ghost" onclick="location.hash='/'">
        ← На головну
      </button>
    </div>
  `;
}

window.__selectBody = function(btn, groupId) {
  document.querySelectorAll(`#${groupId} .option-btn`).forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__saveBodyCheck = async function() {
  const sleep = document.querySelector('#body-sleep .option-btn--selected')?.dataset?.val;
  const energy = document.querySelector('#body-energy .option-btn--selected')?.dataset?.val;
  const stress = document.querySelector('#body-stress .option-btn--selected')?.dataset?.val;

  if (!sleep || !energy || !stress) {
    showToast('Обери всі три параметри!');
    vibrate(100);
    return;
  }

  await setBodyCheck({ sleep, energy, stress });
  await addXp(5);
  showToast('+5 XP! Чекін збережено 🏋️', 'xp');

  const { renderBody } = await import('./body.js');
  document.getElementById('app').innerHTML = await renderBody();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/body' } }));
};
