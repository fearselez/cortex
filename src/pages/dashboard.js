/**
 * CORTEX — Dashboard Page
 * Main screen: Survival Counter + Stats + Today's Sprint preview
 */
import { getAllSettings, getTodaySprints, getTodayIncome, getTotalIncome, getStreak, daysUntilDeadline, getLevel, getNextLevel, getSetting } from '../db.js';
import { formatUSD } from '../utils.js';

export async function renderDashboard() {
  const s = await getAllSettings();
  const days = daysUntilDeadline(s.deadline);
  const dailyCost = (s.rentGoal / 30).toFixed(0);
  const sprints = await getTodaySprints();
  const completedSprints = sprints.filter(sp => sp.completed);
  const todayEarned = await getTodayIncome();
  const totalEarned = await getTotalIncome();
  const streak = await getStreak();
  const totalXp = s.totalXp || 0;
  const level = getLevel(totalXp);
  const nextLevelXp = getNextLevel(totalXp);
  const progressPct = Math.min(100, ((totalEarned / s.rentGoal) * 100)).toFixed(1);
  const xpPct = nextLevelXp > 0 ? Math.min(100, ((totalXp - level.xp) / (nextLevelXp - level.xp)) * 100) : 100;
  const totalMin = completedSprints.reduce((sum, sp) => sum + (sp.actualMin || 0), 0);

  return `
    <div class="page stack">
      <!-- Survival Counter -->
      <div class="survival">
        <div class="survival__days" id="survival-days">${days}</div>
        <div class="survival__label">днів до свободи</div>
        <div class="survival__cost">Кожен день коштує ${formatUSD(dailyCost)}</div>
      </div>

      <!-- XP Bar -->
      <div class="card card--glass">
        <div class="xp-bar">
          <div class="xp-bar__level">LV${level.level}</div>
          <div class="xp-bar__track">
            <div class="xp-bar__fill" style="width: ${xpPct}%"></div>
          </div>
          <div class="xp-bar__text">${totalXp} XP</div>
        </div>
        <div class="text-xs text-muted mt-sm">${level.name} → ${nextLevelXp} XP до наступного рівня</div>
      </div>

      <!-- Today Stats -->
      <div class="stat-grid">
        <div class="card stat-card">
          <div class="stat-card__value text-accent">⚡ ${completedSprints.length}</div>
          <div class="stat-card__label">Спринтів сьогодні</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value text-success">${formatUSD(todayEarned)}</div>
          <div class="stat-card__label">Заробив сьогодні</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value" style="color: var(--warning)">🕐 ${totalMin}хв</div>
          <div class="stat-card__label">Час в роботі</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__value" style="color: var(--danger)">🔥 ${streak}</div>
          <div class="stat-card__label">Днів підряд</div>
        </div>
      </div>

      <!-- Financial Progress -->
      <div class="card card--glass">
        <div class="flex flex-between items-center mb-sm">
          <span class="text-sm font-bold">До оренди</span>
          <span class="text-sm text-accent font-bold">${progressPct}%</span>
        </div>
        <div class="progress">
          <div class="progress__fill ${progressPct >= 100 ? 'progress__fill--success' : ''}" style="width: ${Math.min(progressPct, 100)}%"></div>
        </div>
        <div class="flex flex-between mt-sm">
          <span class="text-xs text-muted">${formatUSD(totalEarned)} зібрано</span>
          <span class="text-xs text-muted">${formatUSD(s.rentGoal)} ціль</span>
        </div>
      </div>

      <!-- Quick Action -->
      <button class="btn btn--primary btn--lg" onclick="location.hash='/sprint'" id="btn-start-sprint">
        ⚡ Почати спринт
      </button>
    </div>
  `;
}
