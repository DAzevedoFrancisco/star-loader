import { ACHIEVEMENTS } from '../constants';
import type { AppSettings, DailyHint, DeadlineUnit, Goal, GoalStats, Language, ThemeId, Transaction, UnlockedAchievement, UserProfile, ViewMode } from '../types';
import { consecutiveStreak, dueDateKey, isoNow, toDateKey, todayKey } from '../utils/dates';
import { arithmeticTotal } from '../utils/money';
import { generateWalletNumber } from '../utils/wallet';
import { getDb } from './client';
import { countWalletDeposits, getLifetimeSaved, hasCompletedClosedGoal, listGoalLedger, refundGoalToWallet, saveToGoal, withdrawFromGoal } from './wallet';
import { levelForSaved } from '../utils/levels';

export {
  depositToWallet,
  getDailyDepositState,
  getDailyMarkState,
  getLastLedgerEntry,
  getLevelProgress,
  getLifetimeSaved,
  getWallet,
  hideLedgerEntry,
  listVisibleLedger,
  saveToGoal,
  withdrawFromGoal,
} from './wallet';

type GoalRow = {
  id: number;
  name: string;
  icon: string;
  color: string;
  limit_n: number;
  multiplier: number;
  currency: string;
  vault_locked: number;
  pin_hash: string | null;
  view_mode: ViewMode;
  created_at: string;
  completed_at: string | null;
  deadline_value: number | null;
  deadline_unit: string | null;
  due_at: string | null;
};

type GoalStatRow = GoalRow & {
  marked_count: number;
  saved_units: number;
};

function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    limitN: row.limit_n,
    multiplier: row.multiplier,
    currency: row.currency,
    vaultLocked: row.vault_locked === 1,
    pinHash: row.pin_hash,
    viewMode: row.view_mode,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    deadlineValue: row.deadline_value ?? null,
    deadlineUnit: parseDeadlineUnit(row.deadline_unit),
    dueAt: row.due_at ?? null,
  };
}

function parseDeadlineUnit(raw: string | null): DeadlineUnit | null {
  if (raw === 'weeks' || raw === 'months' || raw === 'years') return raw;
  return null;
}

function withStats(row: GoalStatRow): GoalStats {
  const goal = mapGoal(row);
  const savedAmount = row.saved_units * goal.multiplier;
  const targetAmount = arithmeticTotal(goal.limitN, goal.multiplier);
  return {
    ...goal,
    markedCount: row.marked_count,
    savedUnits: row.saved_units,
    savedAmount,
    targetAmount,
    remainingAmount: Math.max(0, targetAmount - savedAmount),
    percent: targetAmount === 0 ? 0 : Math.min(100, (savedAmount / targetAmount) * 100),
  };
}

export async function listGoals(): Promise<GoalStats[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<GoalStatRow>(
    `SELECT g.*,
            COALESCE(s.marked_count, 0) AS marked_count,
            COALESCE(s.saved_units, 0) AS saved_units
     FROM goals g
     LEFT JOIN (
       SELECT goal_id, COUNT(*) AS marked_count, SUM(cell_number) AS saved_units
       FROM saved_cells
       GROUP BY goal_id
     ) s ON s.goal_id = g.id
     ORDER BY g.created_at DESC`,
  );
  return rows.map(withStats);
}

export async function getGoal(id: number): Promise<GoalStats | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<GoalStatRow>(
    `SELECT g.*,
            COALESCE(s.marked_count, 0) AS marked_count,
            COALESCE(s.saved_units, 0) AS saved_units
     FROM goals g
     LEFT JOIN (
       SELECT goal_id, COUNT(*) AS marked_count, SUM(cell_number) AS saved_units
       FROM saved_cells
       WHERE goal_id = ?
       GROUP BY goal_id
     ) s ON s.goal_id = g.id
     WHERE g.id = ?`,
    [id, id],
  );
  return row ? withStats(row) : null;
}

export async function createGoal(input: {
  name: string;
  icon: string;
  color: string;
  limitN: number;
  multiplier: number;
  currency: string;
  vaultLocked: boolean;
  pinHash: string | null;
  viewMode?: ViewMode;
  deadlineValue: number;
  deadlineUnit: DeadlineUnit;
}): Promise<number> {
  const db = await getDb();
  const createdAt = new Date();
  const result = await db.runAsync(
    `INSERT INTO goals (name, icon, color, limit_n, multiplier, currency, vault_locked, pin_hash, view_mode, created_at, deadline_value, deadline_unit, due_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.icon,
      input.color,
      input.limitN,
      input.multiplier,
      input.currency,
      input.vaultLocked ? 1 : 0,
      input.pinHash,
      input.viewMode ?? 'grid',
      createdAt.toISOString(),
      input.deadlineValue,
      input.deadlineUnit,
      dueDateKey(createdAt, input.deadlineValue, input.deadlineUnit),
    ],
  );
  return Number(result.lastInsertRowId);
}

export async function updateGoal(
  id: number,
  patch: Partial<
    Pick<
      Goal,
      'name' | 'icon' | 'color' | 'vaultLocked' | 'pinHash' | 'viewMode' | 'completedAt' | 'deadlineValue' | 'deadlineUnit' | 'dueAt'
    >
  >,
): Promise<void> {
  const db = await getDb();
  const current = await getGoal(id);
  if (!current) return;

  const deadlineValue = patch.deadlineValue === undefined ? current.deadlineValue : patch.deadlineValue;
  const deadlineUnit = patch.deadlineUnit === undefined ? current.deadlineUnit : patch.deadlineUnit;
  const dueAt =
    patch.dueAt !== undefined
      ? patch.dueAt
      : deadlineValue != null && deadlineUnit
        ? dueDateKey(new Date(current.createdAt), deadlineValue, deadlineUnit)
        : current.dueAt;

  await db.runAsync(
    `UPDATE goals
     SET name = ?, icon = ?, color = ?, vault_locked = ?, pin_hash = ?, view_mode = ?, completed_at = ?,
         deadline_value = ?, deadline_unit = ?, due_at = ?
     WHERE id = ?`,
    [
      patch.name ?? current.name,
      patch.icon ?? current.icon,
      patch.color ?? current.color,
      (patch.vaultLocked ?? current.vaultLocked) ? 1 : 0,
      patch.pinHash === undefined ? current.pinHash : patch.pinHash,
      patch.viewMode ?? current.viewMode,
      patch.completedAt === undefined ? current.completedAt : patch.completedAt,
      deadlineValue,
      deadlineUnit,
      dueAt,
      id,
    ],
  );
}

export async function deleteGoal(id: number): Promise<void> {
  const goal = await getGoal(id);
  if (!goal) return;
  const cells = await listSavedCells(id);
  if (goal.savedAmount > 0) {
    await refundGoalToWallet(id, goal.savedAmount, goal.name, cells);
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM goals WHERE id = ?', [id]);
}

export async function resetGoal(id: number): Promise<void> {
  const goal = await getGoal(id);
  if (!goal) return;
  const cells = await listSavedCells(id);
  if (goal.savedAmount > 0) {
    await refundGoalToWallet(id, goal.savedAmount, goal.name, cells);
  }
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM saved_cells WHERE goal_id = ?', [id]);
    await db.runAsync('UPDATE goals SET completed_at = NULL WHERE id = ?', [id]);
  });
}

export async function listSavedCells(goalId: number): Promise<number[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ cell_number: number }>(
    'SELECT cell_number FROM saved_cells WHERE goal_id = ? ORDER BY cell_number',
    [goalId],
  );
  return rows.map((row) => row.cell_number);
}

export async function listTransactions(goalId: number): Promise<Transaction[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    goal_id: number;
    type: 'deposit' | 'withdrawal';
    amount: number;
    cells_json: string;
    created_at: string;
  }>(
    'SELECT * FROM transactions WHERE goal_id = ? ORDER BY created_at ASC',
    [goalId],
  );
  const legacy = rows.map((row) => ({
    id: row.id,
    goalId: row.goal_id,
    type: row.type,
    amount: row.amount,
    cells: JSON.parse(row.cells_json) as number[],
    createdAt: row.created_at,
  }));
  const fromLedger: Transaction[] = (await listGoalLedger(goalId))
    .filter((item) => item.type === 'goal_save' || item.type === 'goal_withdraw')
    .map((item) => ({
      id: item.id,
      goalId,
      type: (item.type === 'goal_save' ? 'deposit' : 'withdrawal') as Transaction['type'],
      amount: item.amount,
      cells: item.cells,
      createdAt: item.createdAt,
    }));
  return [...legacy, ...fromLedger].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
}

async function refreshCompletion(goalId: number): Promise<void> {
  const goal = await getGoal(goalId);
  if (!goal) return;
  const complete = goal.markedCount >= goal.limitN;
  await updateGoal(goalId, {
    completedAt: complete ? goal.completedAt ?? isoNow() : null,
  });
}

export async function countMarksToday(): Promise<number> {
  const db = await getDb();
  const today = todayKey();
  const rows = await db.getAllAsync<{ saved_at: string }>('SELECT saved_at FROM saved_cells');
  return rows.filter((row) => toDateKey(new Date(row.saved_at)) === today).length;
}

export async function markCells(
  goalId: number,
  cells: number[],
  type: 'deposit' | 'withdrawal',
): Promise<void> {
  const goal = await getGoal(goalId);
  if (!goal) return;
  if (type === 'deposit') {
    await saveToGoal(goalId, cells, goal.multiplier, goal.name);
  } else {
    await withdrawFromGoal(
      goalId,
      cells,
      goal.multiplier,
      goal.name,
      goal.vaultLocked,
      Boolean(goal.completedAt),
    );
  }
  await refreshCompletion(goalId);
}

export async function listUnlockedAchievements(): Promise<UnlockedAchievement[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; unlocked_at: string }>(
    'SELECT key, unlocked_at FROM achievements',
  );
  const byKey = new Map(rows.map((row) => [row.key, row.unlocked_at]));
  return ACHIEVEMENTS.filter((item) => byKey.has(item.key)).map((item) => ({
    ...item,
    unlockedAt: byKey.get(item.key)!,
  }));
}

async function unlockAchievement(key: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR IGNORE INTO achievements (key, unlocked_at) VALUES (?, ?)',
    [key, isoNow()],
  );
}

export async function evaluateAchievements(extra?: {
  comboUsed?: boolean;
  afterWithdrawal?: boolean;
}): Promise<string[]> {
  const db = await getDb();
  const before = new Set(
    (await db.getAllAsync<{ key: string }>('SELECT key FROM achievements')).map((row) => row.key),
  );

  const goalCount = (await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM goals'))?.c ?? 0;
  const markedCount =
    (await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM saved_cells'))?.c ?? 0;
  const bigTable =
    (await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM goals WHERE limit_n >= 100'))?.c ?? 0;
  const completed =
    (await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM goals WHERE completed_at IS NOT NULL'))?.c ?? 0;
  const marks = await db.getAllAsync<{ saved_at: string }>('SELECT saved_at FROM saved_cells');
  const streak = consecutiveStreak(marks.map((row) => toDateKey(new Date(row.saved_at))));

  if (goalCount >= 1) await unlockAchievement('first_goal');
  if (markedCount >= 1) await unlockAchievement('first_mark');
  if (streak >= 7) await unlockAchievement('streak_7');
  if (streak >= 30) await unlockAchievement('streak_30');
  if (completed >= 1) await unlockAchievement('goal_complete');
  if (bigTable >= 1) await unlockAchievement('big_table');
  if (extra?.comboUsed || (await hasComboSave())) await unlockAchievement('combo_master');
  if (extra?.afterWithdrawal || (await hasComebackSave())) await unlockAchievement('comeback');
  if ((await countWalletDeposits()) >= 1) await unlockAchievement('first_deposit');
  if (await hasDoubleDepositDay()) await unlockAchievement('double_deposit');
  if (await hasCompletedClosedGoal()) await unlockAchievement('closed_vault');

  const level = levelForSaved(await getLifetimeSaved()).level;
  if (level >= 2) await unlockAchievement('level_saver');
  if (level >= 3) await unlockAchievement('level_consistent');
  if (level >= 4) await unlockAchievement('level_advanced');
  if (level >= 5) await unlockAchievement('level_master');
  if (level >= 6) await unlockAchievement('level_legend');

  const completedGoals = (await listGoals()).filter((goal) => goal.completedAt);
  const maxCompleted = completedGoals.reduce((max, goal) => Math.max(max, goal.targetAmount), 0);
  if (maxCompleted >= 1000) await unlockAchievement('slots_2');
  if (maxCompleted >= 5000) await unlockAchievement('slots_5');
  if (maxCompleted >= 10000) await unlockAchievement('slots_8');

  const after = await db.getAllAsync<{ key: string }>('SELECT key FROM achievements');
  return after.map((row) => row.key).filter((key) => !before.has(key));
}

export async function listMarkDays(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ saved_at: string }>('SELECT saved_at FROM saved_cells');
  return [...new Set(rows.map((row) => toDateKey(new Date(row.saved_at))))].sort().reverse();
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const map = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const legacy = map.reminderFrequency;
  const parsedDays = map.reminderDays ? (JSON.parse(map.reminderDays) as number[]) : undefined;
  const reminderDays =
    parsedDays ??
    (legacy === 'daily' ? [1, 2, 3, 4, 5, 6, 7] : legacy === 'weekly' ? [2] : [2, 3, 4, 5, 6]);
  return {
    reminderEnabled: map.reminderEnabled ? map.reminderEnabled === '1' : legacy === 'daily' || legacy === 'weekly',
    reminderDays,
    reminderHour: Number(map.reminderHour ?? 9),
    reminderMinute: Number(map.reminderMinute ?? 0),
    theme: parseTheme(map.theme),
    haptics: map.haptics !== '0',
    showDailyHint: map.showDailyHint !== '0',
    defaultViewMode: map.defaultViewMode === 'list' ? 'list' : 'grid',
    dailyHint: parseDailyHint(map.dailyHint),
    language: parseLanguage(map.language),
    currency: map.currency || 'MT',
  };
}

function parseTheme(raw?: string): ThemeId {
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  return 'light';
}

function parseLanguage(raw?: string): Language {
  if (raw === 'pt' || raw === 'en' || raw === 'fr') return raw;
  return 'pt';
}

function parseDailyHint(raw?: string): DailyHint | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DailyHint | null;
    if (!parsed?.date || !parsed.goalId || !parsed.cell) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  const entries: [string, string][] = [
    ['reminderEnabled', settings.reminderEnabled ? '1' : '0'],
    ['reminderDays', JSON.stringify(settings.reminderDays)],
    ['reminderHour', String(settings.reminderHour)],
    ['reminderMinute', String(settings.reminderMinute)],
    ['theme', settings.theme],
    ['haptics', settings.haptics ? '1' : '0'],
    ['showDailyHint', settings.showDailyHint ? '1' : '0'],
    ['defaultViewMode', settings.defaultViewMode],
    ['dailyHint', JSON.stringify(settings.dailyHint)],
    ['language', settings.language],
    ['currency', settings.currency],
  ];
  for (const [key, value] of entries) {
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value],
    );
  }
}

export async function getProfile(): Promise<UserProfile | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    first_name: string;
    last_name: string;
    birth_date: string;
    gender: UserProfile['gender'];
    avatar_type: UserProfile['avatarType'];
    avatar_value: string;
  }>('SELECT * FROM profile WHERE id = 1');
  if (!row) return null;
  return {
    firstName: row.first_name,
    lastName: row.last_name,
    birthDate: row.birth_date,
    gender: row.gender,
    avatarType: row.avatar_type,
    avatarValue: row.avatar_value,
  };
}

export async function clearConfiguration(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM history_hidden;
    DELETE FROM ledger;
    DELETE FROM wallet;
    DELETE FROM transactions;
    DELETE FROM saved_cells;
    DELETE FROM goals;
    DELETE FROM achievements;
    DELETE FROM settings;
    DELETE FROM profile;
  `);
  await db.runAsync(
    'INSERT INTO wallet (id, number, balance, created_at) VALUES (1, ?, 0, ?)',
    [generateWalletNumber(), isoNow()],
  );
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO profile (id, first_name, last_name, birth_date, gender, avatar_type, avatar_value, created_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       first_name = excluded.first_name,
       last_name = excluded.last_name,
       birth_date = excluded.birth_date,
       gender = excluded.gender,
       avatar_type = excluded.avatar_type,
       avatar_value = excluded.avatar_value`,
    [
      profile.firstName.trim(),
      profile.lastName.trim(),
      profile.birthDate,
      profile.gender,
      profile.avatarType,
      profile.avatarValue,
      isoNow(),
    ],
  );
}

export async function getWeeklySaved(): Promise<number> {
  const db = await getDb();
  const start = new Date();
  const day = start.getDay();
  const diff = day === 0 ? 6 : day - 1;
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - diff);
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM ledger
     WHERE type = 'goal_save' AND created_at >= ?`,
    [start.toISOString()],
  );
  const legacy = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM transactions
     WHERE type = 'deposit' AND created_at >= ?`,
    [start.toISOString()],
  );
  return (row?.total ?? 0) + (legacy?.total ?? 0);
}

async function hasDoubleDepositDay(): Promise<boolean> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ created_at: string }>(
    `SELECT created_at FROM ledger WHERE type = 'wallet_deposit'`,
  );
  const byDay = new Map<string, number>();
  for (const item of rows) {
    const key = toDateKey(new Date(item.created_at));
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }
  return [...byDay.values()].some((count) => count >= 2);
}

async function hasComboSave(): Promise<boolean> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ cells_json: string }>(
    `SELECT cells_json FROM ledger WHERE type = 'goal_save'`,
  );
  if (rows.some((row) => (JSON.parse(row.cells_json) as number[]).length > 1)) return true;
  const legacy = await db.getAllAsync<{ cells_json: string }>(
    `SELECT cells_json FROM transactions WHERE type = 'deposit'`,
  );
  return legacy.some((row) => (JSON.parse(row.cells_json) as number[]).length > 1);
}

async function hasComebackSave(): Promise<boolean> {
  const db = await getDb();
  const withdraw = await db.getFirstAsync<{ created_at: string }>(
    `SELECT created_at FROM ledger WHERE type = 'goal_withdraw' ORDER BY created_at ASC LIMIT 1`,
  );
  if (!withdraw) {
    const legacy = await db.getFirstAsync<{ created_at: string }>(
      `SELECT created_at FROM transactions WHERE type = 'withdrawal' ORDER BY created_at ASC LIMIT 1`,
    );
    if (!legacy) return false;
    const afterLegacy = await db.getFirstAsync<{ c: number }>(
      `SELECT COUNT(*) AS c FROM ledger WHERE type = 'goal_save' AND created_at > ?`,
      [legacy.created_at],
    );
    const afterOld = await db.getFirstAsync<{ c: number }>(
      `SELECT COUNT(*) AS c FROM transactions WHERE type = 'deposit' AND created_at > ?`,
      [legacy.created_at],
    );
    return (afterLegacy?.c ?? 0) + (afterOld?.c ?? 0) > 0;
  }
  const after = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM ledger WHERE type = 'goal_save' AND created_at > ?`,
    [withdraw.created_at],
  );
  return (after?.c ?? 0) > 0;
}

type Hint = {
  goalId: number;
  name: string;
  cell: number;
  value: number;
  currency: string;
};

function pickUnmarkedCell(limitN: number, marked: Set<number>): number | null {
  const unmarked: number[] = [];
  for (let n = 1; n <= limitN; n += 1) {
    if (!marked.has(n)) unmarked.push(n);
  }
  if (unmarked.length === 0) return null;
  const band = unmarked.slice(0, 5);
  return band[Math.floor(Math.random() * band.length)] ?? null;
}

export async function getReminderHint(): Promise<Hint | null> {
  const goals = await listGoals();
  const active = goals.find((goal) => !goal.completedAt && goal.percent < 100);
  if (!active) return null;
  const marked = new Set(await listSavedCells(active.id));
  const cell = pickUnmarkedCell(active.limitN, marked);
  if (cell == null) return null;
  return {
    goalId: active.id,
    name: active.name,
    cell,
    value: cell * active.multiplier,
    currency: active.currency,
  };
}

export async function resolveDailyHint(): Promise<Hint | null> {
  const settings = await getSettings();
  const today = todayKey();
  const stored = settings.dailyHint;

  if (stored?.date === today) {
    const goal = await getGoal(stored.goalId);
    if (!goal || goal.completedAt) return null;
    const marked = new Set(await listSavedCells(stored.goalId));
    if (marked.has(stored.cell)) return null;
    return {
      goalId: stored.goalId,
      name: goal.name,
      cell: stored.cell,
      value: stored.cell * goal.multiplier,
      currency: goal.currency,
    };
  }

  const picked = await getReminderHint();
  await saveSettings({
    ...settings,
    dailyHint: picked ? { date: today, goalId: picked.goalId, cell: picked.cell } : null,
  });
  return picked;
}
