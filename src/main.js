/**
 * CORTEX v2 — Main Entry Point
 * Personal Life Operating System
 */
import { registerRoute, initRouter, getCurrentRoute } from './router.js';
import { getSetting } from './db.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderSchedule } from './pages/schedule.js';
import { renderTraining } from './pages/training.js';
import { renderGoals } from './pages/goals.js';
import { renderNutrition } from './pages/nutrition.js';
import { renderWhy } from './pages/why.js';
import { renderSprint } from './pages/sprint.js';
import { renderFinance } from './pages/finance.js';
import { renderRules } from './pages/rules.js';
import { renderBody } from './pages/body.js';
import { renderEmergency } from './pages/emergency.js';
import { renderSettings, renderOnboarding } from './pages/settings.js';
import { renderProblems } from './pages/problems.js';
import { renderSprintHistory } from './pages/sprint-history.js';
import { renderForbidden } from './pages/forbidden.js';
import { renderIdeas } from './pages/ideas.js';

// --- Register Routes ---
registerRoute('/', renderDashboard);
registerRoute('/schedule', renderSchedule);
registerRoute('/training', renderTraining);
registerRoute('/goals', renderGoals);
registerRoute('/nutrition', renderNutrition);
registerRoute('/why', renderWhy);
registerRoute('/sprint', renderSprint);
registerRoute('/finance', renderFinance);
registerRoute('/rules', renderRules);
registerRoute('/body', renderBody);
registerRoute('/emergency', renderEmergency);
registerRoute('/settings', renderSettings);
registerRoute('/onboarding', renderOnboarding);
registerRoute('/problems', renderProblems);
registerRoute('/sprint-history', renderSprintHistory);
registerRoute('/forbidden', renderForbidden);
registerRoute('/ideas', renderIdeas);

// --- More menu state ---
let moreMenuOpen = false;

// --- Bottom Navigation ---
function renderNav() {
  const nav = document.createElement('nav');
  nav.className = 'nav';
  nav.id = 'main-nav';
  nav.innerHTML = `
    <button class="nav__item" data-route="/" onclick="location.hash='/'" id="nav-home">
      🏠<span>Головна</span>
    </button>
    <button class="nav__item" data-route="/training" onclick="location.hash='/training'" id="nav-training">
      💪<span>Тренування</span>
    </button>
    <button class="nav__item" data-route="/goals" onclick="location.hash='/goals'" id="nav-goals">
      🎯<span>Цілі</span>
    </button>
    <button class="nav__item" data-route="/nutrition" onclick="location.hash='/nutrition'" id="nav-nutrition">
      🥗<span>Їжа</span>
    </button>
    <button class="nav__item" data-route="/more" onclick="window.__toggleMore()" id="nav-more">
      ☰<span>Ще</span>
    </button>
  `;
  document.body.appendChild(nav);

  // More menu overlay
  const more = document.createElement('div');
  more.id = 'more-menu';
  more.style.cssText = 'display:none;position:fixed;bottom:calc(var(--nav-h) + var(--safe-b));left:0;right:0;z-index:99;padding:8px 16px;';
  more.innerHTML = `
    <div class="card card--glass stack--sm" style="padding:8px 0;">
      <a class="nav-more-item" onclick="window.__goMore('/why')">🔥 Для чого це все</a>
      <a class="nav-more-item" onclick="window.__goMore('/problems')">🔴 Головні проблеми</a>
      <a class="nav-more-item" onclick="window.__goMore('/forbidden')">🚫 Заборонено</a>
      <a class="nav-more-item" onclick="window.__goMore('/ideas')">💡 Ідеї</a>
      <a class="nav-more-item" onclick="window.__goMore('/schedule')">📅 Розпорядок</a>
      <a class="nav-more-item" onclick="window.__goMore('/sprint')">⚡ Спринт</a>
      <a class="nav-more-item" onclick="window.__goMore('/finance')">💰 Фінанси</a>
      <a class="nav-more-item" onclick="window.__goMore('/rules')">📋 Правила</a>
      <a class="nav-more-item" onclick="window.__goMore('/body')">🏋️ Тіло</a>
      <a class="nav-more-item" onclick="window.__goMore('/emergency')">🚨 SOS</a>
      <a class="nav-more-item" onclick="window.__goMore('/settings')">⚙️ Налаштування</a>
    </div>
  `;
  document.body.appendChild(more);

  const style = document.createElement('style');
  style.textContent = `.nav-more-item{display:block;padding:12px 20px;color:var(--t1);text-decoration:none;font-size:.9rem;cursor:pointer;transition:background .15s;font-family:var(--font)}.nav-more-item:active{background:var(--bg-card-h)}`;
  document.head.appendChild(style);
}

window.__toggleMore = function() {
  moreMenuOpen = !moreMenuOpen;
  document.getElementById('more-menu').style.display = moreMenuOpen ? 'block' : 'none';
};

window.__goMore = function(route) {
  moreMenuOpen = false;
  document.getElementById('more-menu').style.display = 'none';
  location.hash = route;
};

function updateNavActive() {
  const route = getCurrentRoute();
  moreMenuOpen = false;
  const mm = document.getElementById('more-menu');
  if (mm) mm.style.display = 'none';

  document.querySelectorAll('.nav__item').forEach(item => {
    item.classList.toggle('nav__item--active', item.dataset.route === route);
  });
}

// --- Init ---
async function init() {
  const onboardingDone = await getSetting('onboardingDone');

  if (!onboardingDone) {
    const appEl = document.getElementById('app');
    appEl.innerHTML = await renderOnboarding();
    return;
  }

  renderNav();
  const appEl = document.getElementById('app');
  initRouter(appEl);

  window.addEventListener('hashchange', updateNavActive);
  window.addEventListener('page:mounted', updateNavActive);
  setTimeout(updateNavActive, 50);

  document.addEventListener('click', (e) => {
    if (moreMenuOpen && !e.target.closest('#more-menu') && !e.target.closest('#nav-more')) {
      moreMenuOpen = false;
      document.getElementById('more-menu').style.display = 'none';
    }
  });
}

init();
