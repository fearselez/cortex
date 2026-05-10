/**
 * CORTEX v2 — Nutrition Page
 * Allowed foods + recipes & Forbidden foods
 */
import { getMeals, addMeal, deleteMeal } from '../db.js';
import { showToast } from '../utils.js';

const MEAL_CATEGORIES = ['сніданок', 'обід', 'вечеря', 'перекус', 'напій'];

export async function renderNutrition() {
  const meals = await getMeals();
  const allowed = meals.filter(m => m.type === 'allowed');
  const forbidden = meals.filter(m => m.type === 'forbidden');

  const mealCard = (m) => `
    <div class="card meal-card ${m.type === 'forbidden' ? 'meal-card--forbidden' : ''}" id="meal-${m.id}">
      <div class="flex flex-between items-center">
        <div class="text-base font-bold">${m.type === 'forbidden' ? '🚫' : '✅'} ${m.name}</div>
        <button class="del-btn" onclick="window.__deleteMeal(${m.id})">🗑</button>
      </div>
      ${m.category ? `<div class="badge ${m.type === 'forbidden' ? 'badge--danger' : 'badge--success'} mt-sm">${m.category}</div>` : ''}
      ${m.description ? `<div class="text-sm text-muted mt-sm">${m.description}</div>` : ''}
      ${m.recipe ? `
        <div class="mt-sm" style="border-top:1px solid rgba(255,255,255,0.05);padding-top:10px;">
          <div class="text-xs font-bold text-accent mb-sm">🍳 Рецепт:</div>
          <div class="text-sm text-muted" style="white-space:pre-line;line-height:1.6">${m.recipe}</div>
        </div>
      ` : ''}
      ${m.calories ? `<div class="text-xs text-warn mt-sm">🔥 ${m.calories} ккал</div>` : ''}
    </div>
  `;

  return `
    <div class="page stack">
      <h2 class="text-lg font-bold">🥗 Харчування</h2>

      <!-- Tabs -->
      <div class="tabs" id="nutrition-tabs">
        <button class="tab tab--active" data-tab="allowed" onclick="window.__nutritionTab('allowed')">✅ Можна їсти</button>
        <button class="tab" data-tab="forbidden" onclick="window.__nutritionTab('forbidden')">🚫 Заборонено</button>
        <button class="tab" data-tab="add" onclick="window.__nutritionTab('add')">➕ Додати</button>
      </div>

      <!-- Allowed -->
      <div id="tab-allowed">
        ${allowed.length > 0
          ? `<div class="stack--sm">${allowed.map(mealCard).join('')}</div>`
          : `<div class="empty"><div class="empty__icon">🥗</div><div class="empty__text">Додай страви які тобі можна їсти</div></div>`}
      </div>

      <!-- Forbidden (hidden by default) -->
      <div id="tab-forbidden" style="display:none">
        ${forbidden.length > 0
          ? `<div class="stack--sm">${forbidden.map(mealCard).join('')}</div>`
          : `<div class="empty"><div class="empty__icon">🚫</div><div class="empty__text">Додай продукти які тобі заборонено</div></div>`}
      </div>

      <!-- Add Form (hidden by default) -->
      <div id="tab-add" style="display:none">
        <div class="card card--glass stack--sm">
          <div class="text-sm font-bold">➕ Нова страва</div>
          <input type="text" class="input" id="meal-name" placeholder="Назва страви / продукту" />
          <div class="option-group" id="meal-type-group">
            <button class="option-btn option-btn--selected" data-val="allowed" onclick="window.__selectMealType(this)">✅ Можна</button>
            <button class="option-btn" data-val="forbidden" onclick="window.__selectMealType(this)">🚫 Заборонено</button>
          </div>
          <select class="input" id="meal-cat">
            ${MEAL_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
          <textarea class="input" id="meal-desc" placeholder="Опис (необов'язково)"></textarea>
          <textarea class="input" id="meal-recipe" placeholder="Рецепт приготування (покроково)" style="min-height:120px"></textarea>
          <input type="text" class="input" id="meal-cal" placeholder="Калорії (необов'язково)" />
          <button class="btn btn--primary" onclick="window.__addMeal()" id="btn-add-meal">+ Додати</button>
        </div>
      </div>
    </div>
  `;
}

window.__nutritionTab = function(tab) {
  document.querySelectorAll('#nutrition-tabs .tab').forEach(t => t.classList.toggle('tab--active', t.dataset.tab === tab));
  document.getElementById('tab-allowed').style.display = tab === 'allowed' ? '' : 'none';
  document.getElementById('tab-forbidden').style.display = tab === 'forbidden' ? '' : 'none';
  document.getElementById('tab-add').style.display = tab === 'add' ? '' : 'none';
};

window.__selectMealType = function(btn) {
  document.querySelectorAll('#meal-type-group .option-btn').forEach(b => b.classList.remove('option-btn--selected'));
  btn.classList.add('option-btn--selected');
};

window.__addMeal = async function() {
  const name = document.getElementById('meal-name')?.value?.trim();
  if (!name) { showToast('Введи назву!'); return; }
  await addMeal({
    name,
    type: document.querySelector('#meal-type-group .option-btn--selected')?.dataset?.val || 'allowed',
    category: document.getElementById('meal-cat')?.value || '',
    description: document.getElementById('meal-desc')?.value?.trim() || '',
    recipe: document.getElementById('meal-recipe')?.value?.trim() || '',
    calories: document.getElementById('meal-cal')?.value?.trim() || ''
  });
  showToast('Додано! 🥗');
  await rerender();
};

window.__deleteMeal = async function(id) {
  await deleteMeal(id);
  showToast('Видалено');
  await rerender();
};

async function rerender() {
  const { renderNutrition } = await import('./nutrition.js');
  document.getElementById('app').innerHTML = await renderNutrition();
  window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path: '/nutrition' } }));
}
