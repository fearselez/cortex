/**
 * CORTEX v2 — "Для чого це все" Page
 * Your WHY — the core motivation
 */
import { getSetting, setSetting } from '../db.js';
import { showToast } from '../utils.js';

export async function renderWhy() {
  const why = await getSetting('whyText') || '';
  const hasContent = why.trim().length > 0;

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">🔥 Для чого це все</h2>
      <p class="text-sm text-muted">Запиши сюди ЧОМУ ти це робиш. Коли буде важко — перечитай.</p>

      ${hasContent ? `
        <div class="card card--glow" style="padding:24px;">
          <div class="text-base" style="white-space:pre-line;line-height:1.7" id="why-display">${why}</div>
        </div>
        <button class="btn btn--ghost" onclick="window.__editWhy()" id="btn-edit-why">✏️ Редагувати</button>
      ` : `
        <div class="card card--glass" style="padding:32px;text-align:center;">
          <div style="font-size:3rem;margin-bottom:16px;">💭</div>
          <div class="text-sm text-muted" style="line-height:1.6;">
            Навіщо ти прокидаєшся?<br/>
            Від чого тікаєш?<br/>
            До чого йдеш?<br/><br/>
            Запиши це. Чесно. Для себе.
          </div>
        </div>
      `}

      <div id="why-editor" style="${hasContent ? 'display:none' : ''}">
        <div class="card card--glass stack--sm">
          <textarea class="input" id="why-textarea" placeholder="Я роблю це тому що..." style="min-height:200px;line-height:1.7;font-size:1rem;">${why}</textarea>
          <button class="btn btn--primary btn--lg" onclick="window.__saveWhy()" id="btn-save-why">
            💾 Зберегти
          </button>
        </div>
      </div>
    </div>
  `;
}

window.__editWhy = function() {
  const display = document.getElementById('why-display')?.closest('.card');
  const editBtn = document.getElementById('btn-edit-why');
  const editor = document.getElementById('why-editor');
  if (display) display.style.display = 'none';
  if (editBtn) editBtn.style.display = 'none';
  if (editor) editor.style.display = '';
};

window.__saveWhy = async function() {
  const text = document.getElementById('why-textarea')?.value?.trim() || '';
  await setSetting('whyText', text);
  showToast('Збережено. Не забувай навіщо. 🔥');
  const { renderWhy } = await import('./why.js');
  document.getElementById('app').innerHTML = await renderWhy();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/why' } }));
};
