import type { SQLiteDatabase } from 'expo-sqlite';
import { DAILY_CELL_LIMIT, DAILY_DEPOSIT_LIMIT } from '../constants';
import type { LedgerEntry, LedgerType, LevelProgress, Wallet } from '../types';
import { isoNow, toDateKey, todayKey } from '../utils/dates';
import { levelForSaved } from '../utils/levels';
import { roundMoney } from '../utils/money';
import { generateTxnId } from '../utils/wallet';
import { getDb } from './client';
import {
  CellAlreadySavedError,
  ClosedGoalError,
  DailyCellLimitError,
  DailyDepositLimitError,
  InsufficientBalanceError,
  IntegrityError,
  LevelDepositLimitError,
  DailyDepositSumLimitError,
} from './errors';

type DailyDepositState = {
  used: number;
  limit: number;
  remaining: number;
  maxedToday: boolean;
  depositedToday: number;
  remainingAmount: number;
};

type WalletRow = {
  number: string;
  balance: number;
  created_at: string;
};

type LedgerRow = {
  id: number;
  txn_id: string;
  type: LedgerType;
  amount: number;
  balance_before: number;
  balance_after: number;
  goal_id: number | null;
  goal_name: string | null;
  cells_json: string;
  status: 'completed';
  created_at: string;
  hidden: number;
};

function mapWallet(row: WalletRow): Wallet {
  return {
    number: row.number,
    balance: roundMoney(row.balance),
    createdAt: row.created_at,
  };
}

function mapLedger(row: LedgerRow): LedgerEntry {
  return {
    id: row.id,
    txnId: row.txn_id,
    type: row.type,
    amount: roundMoney(row.amount),
    balanceBefore: roundMoney(row.balance_before),
    balanceAfter: roundMoney(row.balance_after),
    goalId: row.goal_id,
    goalName: row.goal_name,
    cells: JSON.parse(row.cells_json) as number[],
    status: row.status,
    createdAt: row.created_at,
    hidden: row.hidden === 1,
  };
}

async function readWallet(db: SQLiteDatabase): Promise<Wallet> {
  const row = await db.getFirstAsync<WalletRow>('SELECT number, balance, created_at FROM wallet WHERE id = 1');
  if (!row) throw new IntegrityError('WALLET_MISSING');
  return mapWallet(row);
}

async function uniqueTxnId(db: SQLiteDatabase): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const txnId = generateTxnId();
    const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM ledger WHERE txn_id = ?', [txnId]);
    if (!existing) return txnId;
  }
  throw new IntegrityError('TXN_ID_COLLISION');
}

async function insertLedger(
  db: SQLiteDatabase,
  input: {
    txnId: string;
    type: LedgerType;
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    goalId?: number | null;
    goalName?: string | null;
    cells: number[];
    createdAt: string;
  },
): Promise<LedgerEntry> {
  const result = await db.runAsync(
    `INSERT INTO ledger (txn_id, type, amount, balance_before, balance_after, goal_id, goal_name, cells_json, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?)`,
    [
      input.txnId,
      input.type,
      input.amount,
      input.balanceBefore,
      input.balanceAfter,
      input.goalId ?? null,
      input.goalName ?? null,
      JSON.stringify(input.cells),
      input.createdAt,
    ],
  );
  return {
    id: Number(result.lastInsertRowId),
    txnId: input.txnId,
    type: input.type,
    amount: input.amount,
    balanceBefore: input.balanceBefore,
    balanceAfter: input.balanceAfter,
    goalId: input.goalId ?? null,
    goalName: input.goalName ?? null,
    cells: input.cells,
    status: 'completed',
    createdAt: input.createdAt,
    hidden: false,
  };
}

export async function getLifetimeSaved(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(CASE WHEN type = 'goal_save' THEN amount WHEN type = 'goal_withdraw' THEN -amount ELSE 0 END), 0) AS total
     FROM ledger`,
  );
  return roundMoney(Math.max(0, row?.total ?? 0));
}

export async function getLevelProgress(): Promise<LevelProgress> {
  return levelForSaved(await getLifetimeSaved());
}

export async function getWallet(): Promise<Wallet> {
  const db = await getDb();
  return readWallet(db);
}

export async function countSavedCellsOn(db: SQLiteDatabase, day = todayKey()): Promise<number> {
  const rows = await db.getAllAsync<{ cells_json: string; created_at: string }>(
    `SELECT cells_json, created_at FROM ledger WHERE type = 'goal_save'`,
  );
  return rows.reduce((sum, row) => {
    if (toDateKey(new Date(row.created_at)) !== day) return sum;
    try {
      return sum + (JSON.parse(row.cells_json) as number[]).length;
    } catch {
      return sum;
    }
  }, 0);
}

export async function getDailyMarkState(): Promise<{ used: number; limit: number; remaining: number }> {
  const db = await getDb();
  const used = await countSavedCellsOn(db);
  return { used, limit: DAILY_CELL_LIMIT, remaining: Math.max(0, DAILY_CELL_LIMIT - used) };
}

export async function getDailyDepositState(): Promise<DailyDepositState> {
  const db = await getDb();
  return dailyDepositsOn(db);
}

export async function depositToWallet(amount: number): Promise<LedgerEntry> {
  const value = roundMoney(amount);
  if (!Number.isFinite(value) || value <= 0) throw new IntegrityError('INVALID_AMOUNT');

  const db = await getDb();
  let entry: LedgerEntry | null = null;

  await db.withTransactionAsync(async () => {
    const wallet = await readWallet(db);
    const level = levelForSaved(await lifetimeSavedOn(db));
    if (value > level.maxDeposit) {
      throw new LevelDepositLimitError(value, level.maxDeposit, level.level);
    }
    const daily = await dailyDepositsOn(db);
    if (daily.remaining <= 0) {
      throw new DailyDepositLimitError(daily.used, daily.limit, daily.maxedToday);
    }
    if (value > daily.remainingAmount) {
      throw new DailyDepositSumLimitError(
        value,
        daily.depositedToday,
        daily.remainingAmount,
        level.maxDeposit,
        level.level,
      );
    }

    const before = wallet.balance;
    const after = roundMoney(before + value);
    const now = isoNow();
    const txnId = await uniqueTxnId(db);
    const updated = await db.runAsync('UPDATE wallet SET balance = ? WHERE id = 1', [after]);
    if (updated.changes !== 1) throw new IntegrityError('WALLET_UPDATE_FAILED');
    const check = await readWallet(db);
    if (Math.abs(check.balance - after) > 0.001) throw new IntegrityError('WALLET_BALANCE_MISMATCH');
    entry = await insertLedger(db, {
      txnId,
      type: 'wallet_deposit',
      amount: value,
      balanceBefore: before,
      balanceAfter: after,
      cells: [],
      createdAt: now,
    });
  });

  if (!entry) throw new IntegrityError('DEPOSIT_ABORTED');
  return entry;
}

export async function saveToGoal(goalId: number, cells: number[], multiplier: number, goalName: string): Promise<LedgerEntry> {
  const unique = [...new Set(cells)].sort((a, b) => a - b);
  if (unique.length === 0) throw new IntegrityError('NO_CELLS');
  const amount = roundMoney(unique.reduce((sum, cell) => sum + cell * multiplier, 0));

  const db = await getDb();
  let entry: LedgerEntry | null = null;

  await db.withTransactionAsync(async () => {
    const wallet = await readWallet(db);
    if (wallet.balance < amount) {
      throw new InsufficientBalanceError(wallet.balance, amount);
    }

    const taken = await db.getAllAsync<{ cell_number: number }>(
      `SELECT cell_number FROM saved_cells WHERE goal_id = ? AND cell_number IN (${unique.map(() => '?').join(',')})`,
      [goalId, ...unique],
    );
    if (taken.length > 0) {
      throw new CellAlreadySavedError(taken.map((row) => row.cell_number));
    }

    const usedToday = await countSavedCellsOn(db);
    if (usedToday + unique.length > DAILY_CELL_LIMIT) {
      throw new DailyCellLimitError(usedToday, DAILY_CELL_LIMIT);
    }

    const before = wallet.balance;
    const after = roundMoney(before - amount);
    const now = isoNow();
    const txnId = await uniqueTxnId(db);

    const updated = await db.runAsync(
      'UPDATE wallet SET balance = ? WHERE id = 1 AND balance >= ?',
      [after, amount],
    );
    if (updated.changes !== 1) throw new InsufficientBalanceError(wallet.balance, amount);

    for (const cell of unique) {
      await db.runAsync(
        'INSERT INTO saved_cells (goal_id, cell_number, saved_at) VALUES (?, ?, ?)',
        [goalId, cell, now],
      );
    }

    const savedCheck = await db.getFirstAsync<{ c: number }>(
      `SELECT COUNT(*) AS c FROM saved_cells WHERE goal_id = ? AND cell_number IN (${unique.map(() => '?').join(',')})`,
      [goalId, ...unique],
    );
    if ((savedCheck?.c ?? 0) !== unique.length) throw new IntegrityError('CELLS_NOT_MARKED');

    const walletCheck = await readWallet(db);
    if (Math.abs(walletCheck.balance - after) > 0.001) throw new IntegrityError('WALLET_NOT_DEBITED');

    entry = await insertLedger(db, {
      txnId,
      type: 'goal_save',
      amount,
      balanceBefore: before,
      balanceAfter: after,
      goalId,
      goalName,
      cells: unique,
      createdAt: now,
    });
  });

  if (!entry) throw new IntegrityError('SAVE_ABORTED');
  return entry;
}

export async function withdrawFromGoal(
  goalId: number,
  cells: number[],
  multiplier: number,
  goalName: string,
  vaultLocked: boolean,
  completed: boolean,
): Promise<LedgerEntry> {
  if (vaultLocked && !completed) throw new ClosedGoalError();
  const unique = [...new Set(cells)].sort((a, b) => a - b);
  if (unique.length === 0) throw new IntegrityError('NO_CELLS');
  const amount = roundMoney(unique.reduce((sum, cell) => sum + cell * multiplier, 0));

  const db = await getDb();
  let entry: LedgerEntry | null = null;

  await db.withTransactionAsync(async () => {
    const wallet = await readWallet(db);
    const marked = await db.getAllAsync<{ cell_number: number }>(
      `SELECT cell_number FROM saved_cells WHERE goal_id = ? AND cell_number IN (${unique.map(() => '?').join(',')})`,
      [goalId, ...unique],
    );
    if (marked.length !== unique.length) throw new IntegrityError('CELL_NOT_MARKED');

    const before = wallet.balance;
    const after = roundMoney(before + amount);
    const now = isoNow();
    const txnId = await uniqueTxnId(db);

    for (const cell of unique) {
      const removed = await db.runAsync(
        'DELETE FROM saved_cells WHERE goal_id = ? AND cell_number = ?',
        [goalId, cell],
      );
      if (removed.changes !== 1) throw new IntegrityError('CELL_UNMARK_FAILED');
    }

    const updated = await db.runAsync('UPDATE wallet SET balance = ? WHERE id = 1', [after]);
    if (updated.changes !== 1) throw new IntegrityError('WALLET_UPDATE_FAILED');
    const walletCheck = await readWallet(db);
    if (Math.abs(walletCheck.balance - after) > 0.001) throw new IntegrityError('WALLET_NOT_CREDITED');

    entry = await insertLedger(db, {
      txnId,
      type: 'goal_withdraw',
      amount,
      balanceBefore: before,
      balanceAfter: after,
      goalId,
      goalName,
      cells: unique,
      createdAt: now,
    });
  });

  if (!entry) throw new IntegrityError('WITHDRAW_ABORTED');
  return entry;
}

export async function refundGoalToWallet(goalId: number, amount: number, goalName: string, cells: number[]): Promise<void> {
  const value = roundMoney(amount);
  if (value <= 0) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const wallet = await readWallet(db);
    const before = wallet.balance;
    const after = roundMoney(before + value);
    const updated = await db.runAsync('UPDATE wallet SET balance = ? WHERE id = 1', [after]);
    if (updated.changes !== 1) throw new IntegrityError('WALLET_UPDATE_FAILED');
    await insertLedger(db, {
      txnId: await uniqueTxnId(db),
      type: 'goal_withdraw',
      amount: value,
      balanceBefore: before,
      balanceAfter: after,
      goalId,
      goalName,
      cells,
      createdAt: isoNow(),
    });
  });
}

export async function listVisibleLedger(): Promise<LedgerEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<LedgerRow>(
    `SELECT l.*, CASE WHEN h.ledger_id IS NULL THEN 0 ELSE 1 END AS hidden
     FROM ledger l
     LEFT JOIN history_hidden h ON h.ledger_id = l.id
     WHERE h.ledger_id IS NULL
     ORDER BY l.created_at DESC, l.id DESC`,
  );
  return rows.map(mapLedger);
}

export async function listGoalLedger(goalId: number): Promise<LedgerEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<LedgerRow>(
    `SELECT l.*, 0 AS hidden
     FROM ledger l
     WHERE l.goal_id = ?
     ORDER BY l.created_at ASC, l.id ASC`,
    [goalId],
  );
  return rows.map(mapLedger);
}

export async function getLastLedgerEntry(): Promise<LedgerEntry | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<LedgerRow>(
    `SELECT l.*, CASE WHEN h.ledger_id IS NULL THEN 0 ELSE 1 END AS hidden
     FROM ledger l
     LEFT JOIN history_hidden h ON h.ledger_id = l.id
     WHERE h.ledger_id IS NULL
     ORDER BY l.created_at DESC, l.id DESC`,
  );
  return row ? mapLedger(row) : null;
}

export async function hideLedgerEntry(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR IGNORE INTO history_hidden (ledger_id, hidden_at) VALUES (?, ?)',
    [id, isoNow()],
  );
}

export async function countWalletDeposits(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM ledger WHERE type = 'wallet_deposit'`,
  );
  return row?.c ?? 0;
}

export async function hasCompletedClosedGoal(): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM goals WHERE vault_locked = 1 AND completed_at IS NOT NULL`,
  );
  return (row?.c ?? 0) > 0;
}

async function lifetimeSavedOn(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(CASE WHEN type = 'goal_save' THEN amount WHEN type = 'goal_withdraw' THEN -amount ELSE 0 END), 0) AS total
     FROM ledger`,
  );
  return roundMoney(Math.max(0, row?.total ?? 0));
}

async function dailyDepositsOn(db: SQLiteDatabase): Promise<DailyDepositState> {
  const rows = await db.getAllAsync<{ created_at: string; amount: number }>(
    `SELECT created_at, amount FROM ledger WHERE type = 'wallet_deposit'`,
  );
  const today = todayKey();
  const todayRows = rows.filter((row) => toDateKey(new Date(row.created_at)) === today);
  const used = todayRows.length;
  const level = levelForSaved(await lifetimeSavedOn(db));
  const depositedToday = roundMoney(todayRows.reduce((sum, row) => sum + row.amount, 0));
  const remainingAmount = roundMoney(Math.max(0, level.maxDeposit - depositedToday));
  const maxedToday = remainingAmount <= 0 && used > 0 && used < DAILY_DEPOSIT_LIMIT;
  return {
    used,
    limit: DAILY_DEPOSIT_LIMIT,
    remaining: remainingAmount <= 0 ? 0 : Math.max(0, DAILY_DEPOSIT_LIMIT - used),
    maxedToday,
    depositedToday,
    remainingAmount,
  };
}
