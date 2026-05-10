/**
 * CORTEX — Database Layer (Dexie.js / IndexedDB)
 * Local-first. All data lives on device.
 */
import Dexie from 'dexie';

export const db = new Dexie('cortex-db');

db.version(1).stores({
  sprints:       '++id, date, type, completed',
  income:        '++id, date, category',
  rules:         '++id, active',
  ruleChecks:    '++id, ruleId, date, [ruleId+date]',
  bodyChecks:    '++id, &date',
  emergencies:   '++id, date',
  dailySummary:  '++id, &date',
  settings:      'key'
});

// --- Default Settings ---
const DEFAULTS = {
  rentGoal:        5000,
  dailyBurn:       20,
  deadline:        getDefaultDeadline(),
  sprintDuration:  25,
  name:            '',
  onboardingDone:  false,
  totalXp:         0
};

function getDefaultDeadline() {
  const d = new Date();
  d.setDate(d.getDate() + 45);
  return d.toISOString().split('T')[0];
}

// --- Settings Helpers ---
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

// --- Sprint Helpers ---
export async function addSprint(sprint) {
  const id = await db.sprints.add({
    date: today(),
    type: 'regular',
    task: '',
    plannedMin: 25,
    actualMin: 0,
    completed: false,
    earnings: 0,
    xp: 0,
    ...sprint
  });
  return id;
}

export async function getTodaySprints() {
  return db.sprints.where('date').equals(today()).toArray();
}

// --- Income Helpers ---
export async function addIncome(entry) {
  return db.income.add({
    date: today(),
    amount: 0,
    category: 'інше',
    note: '',
    ...entry
  });
}

export async function getTotalIncome() {
  const all = await db.income.toArray();
  return all.reduce((sum, e) => sum + (e.amount || 0), 0);
}

export async function getTodayIncome() {
  const entries = await db.income.where('date').equals(today()).toArray();
  return entries.reduce((sum, e) => sum + (e.amount || 0), 0);
}

// --- Rules Helpers ---
export async function getActiveRules() {
  return db.rules.where('active').equals(1).toArray();
}

export async function addRule(text) {
  return db.rules.add({ text, active: 1, createdAt: new Date().toISOString() });
}

export async function toggleRuleCheck(ruleId, status) {
  const d = today();
  const existing = await db.ruleChecks.where('[ruleId+date]').equals([ruleId, d]).first();
  if (existing) {
    await db.ruleChecks.update(existing.id, { status });
  } else {
    await db.ruleChecks.add({ ruleId, date: d, status });
  }
}

export async function getTodayRuleChecks() {
  return db.ruleChecks.where('date').equals(today()).toArray();
}

// --- Body Check Helpers ---
export async function setBodyCheck(data) {
  const d = today();
  const existing = await db.bodyChecks.where('date').equals(d).first();
  if (existing) {
    await db.bodyChecks.update(existing.id, data);
  } else {
    await db.bodyChecks.add({ date: d, ...data });
  }
}

export async function getTodayBodyCheck() {
  return db.bodyChecks.where('date').equals(today()).first();
}

// --- Emergency Helpers ---
export async function logEmergency(result, xp) {
  return db.emergencies.add({
    date: today(),
    timestamp: Date.now(),
    result,
    xpEarned: xp
  });
}

// --- XP Helpers ---
export async function addXp(amount) {
  const current = await getSetting('totalXp');
  await setSetting('totalXp', (current || 0) + amount);
  return (current || 0) + amount;
}

export function getLevel(xp) {
  const levels = [
    { level: 7, xp: 5000, name: 'Free Man' },
    { level: 6, xp: 3500, name: 'Unstoppable' },
    { level: 5, xp: 2000, name: 'Machine' },
    { level: 4, xp: 1000, name: 'Hustler' },
    { level: 3, xp: 500,  name: 'Grinder' },
    { level: 2, xp: 200,  name: 'Survivor' },
    { level: 1, xp: 0,    name: 'Recruit' }
  ];
  for (const l of levels) {
    if (xp >= l.xp) return l;
  }
  return levels[levels.length - 1];
}

export function getNextLevel(xp) {
  const levels = [0, 200, 500, 1000, 2000, 3500, 5000];
  for (const threshold of levels) {
    if (xp < threshold) return threshold;
  }
  return 5000;
}

// --- Daily Summary ---
export async function saveDailySummary() {
  const d = today();
  const sprints = await getTodaySprints();
  const todayInc = await getTodayIncome();
  const rules = await getActiveRules();
  const ruleChecks = await getTodayRuleChecks();
  const doneRules = ruleChecks.filter(r => r.status === 'done').length;

  const summary = {
    date: d,
    totalSprints: sprints.filter(s => s.completed).length,
    totalMin: sprints.reduce((s, sp) => s + (sp.actualMin || 0), 0),
    totalEarned: todayInc,
    totalXp: sprints.reduce((s, sp) => s + (sp.xp || 0), 0),
    rulesDone: doneRules,
    rulesTotal: rules.length
  };

  const existing = await db.dailySummary.where('date').equals(d).first();
  if (existing) {
    await db.dailySummary.update(existing.id, summary);
  } else {
    await db.dailySummary.add(summary);
  }
}

// --- Streak Calculator ---
export async function getStreak() {
  const summaries = await db.dailySummary.orderBy('date').reverse().toArray();
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < summaries.length; i++) {
    const expected = new Date(now);
    expected.setDate(expected.getDate() - i - (isToday(summaries[0]?.date) ? 0 : 1));
    const expStr = expected.toISOString().split('T')[0];
    if (summaries[i]?.date === expStr && summaries[i].totalSprints >= 3) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function isToday(dateStr) {
  return dateStr === today();
}

// --- Utility ---
export function today() {
  return new Date().toISOString().split('T')[0];
}

export function daysUntilDeadline(deadline) {
  const dl = new Date(deadline + 'T23:59:59');
  const now = new Date();
  return Math.max(0, Math.ceil((dl - now) / (1000 * 60 * 60 * 24)));
}
