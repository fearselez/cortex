/**
 * CORTEX — Emergency Button Page
 * 60-second cooling protocol when urge to scroll hits
 */
import { logEmergency, addXp, getAllSettings, daysUntilDeadline, getTotalIncome } from '../db.js';
import { showToast, vibrate, formatUSD } from '../utils.js';

const MESSAGES = [
  'Кожна хвилина скролу — це хвилина в батьківській квартирі.',
  'TikTok не платить оренду. Ти — платиш.',
  '45 днів. Не 45 років. Витримай.',
  'Ти зупинився. Це вже перемога. Тепер поверніся.',
  'Твоє майбутнє "я" буде вдячне за цю хвилину.',
  'Скрол — це анестезія. А тобі потрібна робота.',
  'Кожен, хто з\'їхав, пройшов через ці моменти.',
  'Дискомфорт — тимчасовий. Свобода — назавжди.',
  'Ти сильніший за алгоритм. Доведи це.',
  'Це не відпочинок. Це втеча. Справжній відпочинок — після спринту.'
];

let emergencyTimer = null;
let emergencySeconds = 60;

export async function renderEmergency() {
  const s = await getAllSettings();
  const days = daysUntilDeadline(s.deadline);
  const totalEarned = await getTotalIncome();
  const hourlyRate = totalEarned > 0 ? '$' + (totalEarned / Math.max(1, 45 - days) / 8).toFixed(0) : '$?';

  return `
    <div class="page" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:80vh;text-align:center;">
      <div style="font-size:4rem;margin-bottom:16px;">🚨</div>
      <h2 class="text-xl font-bold">Хочеш відволіктись?</h2>
      <p class="text-sm text-muted mt-sm mb-md" style="max-width:280px;">
        Зупинись. Подумай. 60 секунд — і ти зможеш прийняти рішення з холодною головою.
      </p>

      <div class="stat-grid mb-md" style="width:100%;max-width:320px;">
        <div class="card stat-card">
          <div class="stat-card__value text-danger">${days}</div>
          <div class="stat-card__label">Днів до дедлайну</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value text-warning">${hourlyRate}/год</div>
          <div class="stat-card__label">Твоя ставка</div>
        </div>
      </div>

      <button class="btn btn--danger btn--lg" onclick="window.__startEmergency()" id="btn-emergency-start" style="max-width:320px;">
        ⏱ Запустити 60 секунд
      </button>

      <button class="btn btn--ghost mt-md" onclick="location.hash='/'" style="max-width:320px;">
        Я в порядку, повертаюсь
      </button>
    </div>
  `;
}

window.__startEmergency = async function() {
  emergencySeconds = 60;
  vibrate([100, 50, 100, 50, 100]);

  const message = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
  const s = await getAllSettings();
  const days = daysUntilDeadline(s.deadline);
  const totalEarned = await getTotalIncome();
  const scrollCost = totalEarned > 0 ? (totalEarned / Math.max(1, 45 - days) / 8 / 4).toFixed(0) : '5';

  const overlay = document.createElement('div');
  overlay.className = 'emergency-screen';
  overlay.id = 'emergency-overlay';
  overlay.innerHTML = `
    <div class="emergency-screen__timer" id="emergency-countdown">60</div>
    <div class="emergency-screen__message">"${message}"</div>
    <div class="emergency-screen__cost">💰 Цей скрол коштуватиме ~${formatUSD(scrollCost)}</div>
    <div class="text-sm text-muted">📅 До з'їзду залишилось ${days} днів</div>
    <div class="stack mt-lg" style="width:100%;max-width:300px;" id="emergency-buttons" style="display:none;"></div>
  `;
  document.body.appendChild(overlay);

  emergencyTimer = setInterval(() => {
    emergencySeconds--;
    const display = document.getElementById('emergency-countdown');
    if (display) display.textContent = emergencySeconds;

    if (emergencySeconds <= 0) {
      clearInterval(emergencyTimer);
      vibrate([200, 100, 200]);

      const buttons = document.getElementById('emergency-buttons');
      if (buttons) {
        buttons.style.display = 'block';
        buttons.innerHTML = `
          <button class="btn btn--primary btn--lg" onclick="window.__emergencyReturn()" id="btn-emergency-return">
            💪 Повертаюсь до роботи (+10 XP)
          </button>
          <button class="btn btn--ghost mt-sm" onclick="window.__emergencyBreak()" id="btn-emergency-break">
            ☕ Беру 10-хв перерву
          </button>
        `;
      }
    }
  }, 1000);
};

window.__emergencyReturn = async function() {
  clearInterval(emergencyTimer);
  await logEmergency('returned', 10);
  await addXp(10);
  showToast('+10 XP! Самоконтроль = суперсила 💪', 'xp');
  removeOverlay();
  location.hash = '/sprint';
};

window.__emergencyBreak = async function() {
  clearInterval(emergencyTimer);
  await logEmergency('break', 0);
  showToast('10 хвилин. Таймер йде. ⏱');
  removeOverlay();
  // Could start a break timer here
  location.hash = '/';
};

function removeOverlay() {
  const overlay = document.getElementById('emergency-overlay');
  if (overlay) overlay.remove();
}

window.addEventListener('hashchange', () => {
  clearInterval(emergencyTimer);
  removeOverlay();
});
