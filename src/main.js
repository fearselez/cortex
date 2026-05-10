/**
 * CORTEX — Main Entry Point
 * "Зовнішній Префронтальний Кортекс"
 */
import { registerRoute, initRouter, navigate, getCurrentRoute } from './router.js';
import { getSetting } from './db.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderSprint } from './pages/sprint.js';
import { renderFinance } from './pages/finance.js';
import { renderRules } from './pages/rules.js';
import { renderBody } from './pages/body.js';
import { renderEmergency } from './pages/emergency.js';
import { renderSettings, renderOnboarding } from './pages/settings.js';

// --- Register Routes ---
registerRoute('/', renderDashboard);
registerRoute('/sprint', renderSprint);
registerRoute('/finance', renderFinance);
registerRoute('/rules', renderRules);
registerRoute('/body', renderBody);
registerRoute('/emergency', renderEmergency);
registerRoute('/settings', renderSettings);
registerRoute('/onboarding', renderOnboarding);

// --- Bottom Navigation ---
function renderNav() {
  const nav = document.createElement('nav');
  nav.className = 'nav';
  nav.id = 'main-nav';
  nav.innerHTML = `
    <button class="nav__item" data-route="/" onclick="location.hash='/'" id="nav-home">
      🏠
      <span>Головна</span>
    </button>
    <button class="nav__item" data-route="/sprint" onclick="location.hash='/sprint'" id="nav-sprint">
      ⚡
      <span>Спринт</span>
    </button>
    <button class="nav__item nav__item--emergency" data-route="/emergency" onclick="location.hash='/emergency'" id="nav-emergency">
      🚨
      <span>SOS</span>
    </button>
    <button class="nav__item" data-route="/finance" onclick="location.hash='/finance'" id="nav-finance">
      💰
      <span>Фінанси</span>
    </button>
    <button class="nav__item" data-route="/settings" onclick="location.hash='/settings'" id="nav-settings">
      ⚙️
      <span>Ще</span>
    </button>
  `;
  document.body.appendChild(nav);
}

function updateNavActive() {
  const route = getCurrentRoute();
  document.querySelectorAll('.nav__item').forEach(item => {
    item.classList.toggle('nav__item--active', item.dataset.route === route);
    // Keep emergency special styling
    if (item.dataset.route === '/emergency') {
      if (route === '/emergency') {
        item.classList.add('nav__item--active');
      }
    }
  });
}

// --- Init ---
async function init() {
  const onboardingDone = await getSetting('onboardingDone');

  if (!onboardingDone) {
    // Show onboarding without nav
    const appEl = document.getElementById('app');
    appEl.innerHTML = await renderOnboarding();
    window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/onboarding' } }));
    return;
  }

  // Render nav
  renderNav();

  // Init router
  const appEl = document.getElementById('app');
  initRouter(appEl);

  // Update nav on route changes
  window.addEventListener('hashchange', updateNavActive);
  window.addEventListener('page:mounted', updateNavActive);

  // Initial nav state
  setTimeout(updateNavActive, 50);
}

init();

// --- Register Service Worker (via vite-plugin-pwa) ---
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  });
}
