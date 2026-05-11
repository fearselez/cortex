/**
 * CORTEX v2 — Database Layer (Dexie.js / IndexedDB)
 * Personal Life System. Fill once — reference always.
 */
import Dexie from 'dexie';

export const db = new Dexie('cortex-db');

db.version(2).stores({
  // --- CORE v2 ---
  schedule:      '++id, time, dayType',
  exercises:     '++id, category, name',
  goals:         '++id, completed',
  meals:         '++id, type, category',

  // --- v1 (kept) ---
  sprints:       '++id, date, type, completed',
  income:        '++id, date, category',
  rules:         '++id, active',
  ruleChecks:    '++id, ruleId, date, [ruleId+date]',
  bodyChecks:    '++id, &date',
  emergencies:   '++id, date',
  dailySummary:  '++id, &date',
  settings:      'key'
});

db.version(3).stores({
  problems:      '++id, solved, priority'
});

db.version(4).stores({
  goals:         '++id, completed, goalType'
});

db.version(5).stores({
  forbidden:     '++id, active'
});

db.version(6).stores({
  ideas:         '++id, createdAt'
});

// ========================
//  SETTINGS
// ========================
const DEFAULTS = {
  rentGoal: 5000,
  dailyBurn: 20,
  deadline: getDefaultDeadline(),
  sprintDuration: 25,
  name: '',
  onboardingDone: false,
  totalXp: 0
};

function getDefaultDeadline() {
  const d = new Date();
  d.setDate(d.getDate() + 45);
  return d.toISOString().split('T')[0];
}

export async function getSetting(key) {
  const row = await db.settings.get(key);
  return row ? row.value : DEFAULTS[key];
}

export async function setSetting(key, value) {
  await db.settings.put({ key, value });
}

export async function getAllSettings() {
  const rows = await db.settings.toArray();
  const settings = { ...DEFAULTS };
  rows.forEach(r => { settings[r.key] = r.value; });
  return settings;
}

// ========================
//  SCHEDULE (Розпорядок дня)
// ========================
export async function addScheduleBlock(block) {
  return db.schedule.add({
    time: '08:00',
    endTime: '09:00',
    title: '',
    description: '',
    icon: '📋',
    dayType: 'everyday', // everyday | weekday | weekend | custom
    ...block
  });
}

export async function getScheduleBlocks() {
  return db.schedule.orderBy('time').toArray();
}

export async function updateScheduleBlock(id, data) {
  return db.schedule.update(id, data);
}

export async function deleteScheduleBlock(id) {
  return db.schedule.delete(id);
}

export function getCurrentBlock(blocks) {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Find active block (within start-end range)
  for (let i = 0; i < blocks.length; i++) {
    const [h, m] = blocks[i].time.split(':').map(Number);
    const blockStart = h * 60 + m;
    let blockEnd = blockStart + 60;
    if (blocks[i].endTime) {
      const [eh, em] = blocks[i].endTime.split(':').map(Number);
      blockEnd = eh * 60 + em;
    }
    if (nowMin >= blockStart && nowMin < blockEnd) {
      return { current: blocks[i], index: i, next: blocks[i + 1] || null };
    }
  }
  // No active block — find next upcoming
  for (let i = 0; i < blocks.length; i++) {
    const [h, m] = blocks[i].time.split(':').map(Number);
    if (nowMin < h * 60 + m) return { current: null, index: -1, next: blocks[i] };
  }
  return { current: null, index: -1, next: null };
}

// ========================
//  EXERCISES (Тренування)
// ========================
export async function addExercise(exercise) {
  return db.exercises.add({
    name: '',
    category: 'загальне',
    description: '',
    sets: '',
    reps: '',
    videoUrl: '',
    ...exercise
  });
}

export async function getExercises() {
  return db.exercises.orderBy('category').toArray();
}

export async function getExercisesByCategory(cat) {
  return db.exercises.where('category').equals(cat).toArray();
}

export async function updateExercise(id, data) {
  return db.exercises.update(id, data);
}

export async function deleteExercise(id) {
  return db.exercises.delete(id);
}

// ========================
//  GOALS (Цілі)
// ========================
export async function addGoal(goal) {
  return db.goals.add({
    title: '',
    description: '',
    deadline: '',
    progress: 0,
    completed: 0,
    goalType: 'general',
    steps: [],
    createdAt: new Date().toISOString(),
    ...goal
  });
}

export async function getGoals() {
  return db.goals.toArray();
}

export async function getGoalsByType(type) {
  return db.goals.where('goalType').equals(type).toArray();
}

export async function updateGoal(id, data) {
  return db.goals.update(id, data);
}

export async function deleteGoal(id) {
  return db.goals.delete(id);
}

// ========================
//  MEALS (Харчування)
// ========================
export async function addMeal(meal) {
  return db.meals.add({
    name: '',
    type: 'allowed', // allowed | forbidden
    category: 'обід',
    description: '',
    recipe: '',
    calories: '',
    ...meal
  });
}

export async function getMeals() {
  return db.meals.toArray();
}

export async function getMealsByType(type) {
  return db.meals.where('type').equals(type).toArray();
}

export async function updateMeal(id, data) {
  return db.meals.update(id, data);
}

export async function deleteMeal(id) {
  return db.meals.delete(id);
}

// ========================
//  PROBLEMS (Головні проблеми)
// ========================
export async function addProblem(problem) {
  return db.problems.add({
    title: '',
    description: '',
    solution: '',
    priority: 'medium',
    solved: 0,
    createdAt: new Date().toISOString(),
    ...problem
  });
}

export async function getProblems() {
  return db.problems.toArray();
}

export async function getUnsolvedProblems() {
  return db.problems.where('solved').equals(0).toArray();
}

export async function updateProblem(id, data) {
  return db.problems.update(id, data);
}

export async function deleteProblem(id) {
  return db.problems.delete(id);
}

// ========================
//  FORBIDDEN (Заборонено)
// ========================
export async function addForbidden(item) {
  return db.forbidden.add({
    action: '',
    consequence: '',
    active: 1,
    createdAt: new Date().toISOString(),
    ...item
  });
}

export async function getActiveForbidden() {
  return db.forbidden.where('active').equals(1).toArray();
}

export async function getAllForbidden() {
  return db.forbidden.toArray();
}

export async function updateForbidden(id, data) {
  return db.forbidden.update(id, data);
}

export async function deleteForbidden(id) {
  return db.forbidden.delete(id);
}

// ========================
//  IDEAS (Ідеї)
// ========================
export async function addIdea(idea) {
  const now = new Date().toISOString();
  return db.ideas.add({
    text: '',
    createdAt: now,
    updatedAt: now,
    ...idea
  });
}

export async function getAllIdeas() {
  return db.ideas.orderBy('id').reverse().toArray();
}

export async function updateIdea(id, data) {
  return db.ideas.update(id, { ...data, updatedAt: new Date().toISOString() });
}

export async function deleteIdea(id) {
  return db.ideas.delete(id);
}

// ========================
//  v1 HELPERS (kept)
// ========================
export async function addSprint(sprint) {
  return db.sprints.add({ date: today(), type: 'regular', task: '', plannedMin: 25, actualMin: 0, completed: false, earnings: 0, xp: 0, ...sprint });
}
export async function getTodaySprints() { return db.sprints.where('date').equals(today()).toArray(); }
export async function getAllSprints() { return db.sprints.orderBy('id').reverse().toArray(); }
export async function addIncome(entry) { return db.income.add({ date: today(), amount: 0, category: 'інше', note: '', ...entry }); }
export async function getTotalIncome() { return (await db.income.toArray()).reduce((s, e) => s + (e.amount || 0), 0); }
export async function getTodayIncome() { return (await db.income.where('date').equals(today()).toArray()).reduce((s, e) => s + (e.amount || 0), 0); }
export async function getActiveRules() { return db.rules.where('active').equals(1).toArray(); }
export async function addRule(text) { return db.rules.add({ text, active: 1, createdAt: new Date().toISOString() }); }
export async function toggleRuleCheck(ruleId, status) {
  const d = today();
  const existing = await db.ruleChecks.where('[ruleId+date]').equals([ruleId, d]).first();
  if (existing) await db.ruleChecks.update(existing.id, { status });
  else await db.ruleChecks.add({ ruleId, date: d, status });
}
export async function getTodayRuleChecks() { return db.ruleChecks.where('date').equals(today()).toArray(); }
export async function setBodyCheck(data) {
  const d = today();
  const existing = await db.bodyChecks.where('date').equals(d).first();
  if (existing) await db.bodyChecks.update(existing.id, data);
  else await db.bodyChecks.add({ date: d, ...data });
}
export async function getTodayBodyCheck() { return db.bodyChecks.where('date').equals(today()).first(); }
export async function logEmergency(result, xp) { return db.emergencies.add({ date: today(), timestamp: Date.now(), result, xpEarned: xp }); }
export async function addXp(amount) { const c = await getSetting('totalXp'); await setSetting('totalXp', (c || 0) + amount); return (c || 0) + amount; }
export function getLevel(xp) {
  const levels = [{ level: 7, xp: 5000, name: 'Free Man' },{ level: 6, xp: 3500, name: 'Unstoppable' },{ level: 5, xp: 2000, name: 'Machine' },{ level: 4, xp: 1000, name: 'Hustler' },{ level: 3, xp: 500, name: 'Grinder' },{ level: 2, xp: 200, name: 'Survivor' },{ level: 1, xp: 0, name: 'Recruit' }];
  for (const l of levels) { if (xp >= l.xp) return l; } return levels[levels.length - 1];
}
export function getNextLevel(xp) { for (const t of [0,200,500,1000,2000,3500,5000]) { if (xp < t) return t; } return 5000; }

export async function getStreak() {
  const summaries = await db.dailySummary.orderBy('date').reverse().toArray();
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < summaries.length; i++) {
    const expected = new Date(now); expected.setDate(expected.getDate() - i);
    if (summaries[i]?.date === expected.toISOString().split('T')[0] && summaries[i].totalSprints >= 1) streak++;
    else break;
  }
  return streak;
}

export function today() { return new Date().toISOString().split('T')[0]; }
export function daysUntilDeadline(deadline) {
  const dl = new Date(deadline + 'T23:59:59');
  return Math.max(0, Math.ceil((dl - new Date()) / (1000 * 60 * 60 * 24)));
}
