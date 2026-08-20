export class DailyDepositLimitError extends Error {
  name = 'DAILY_DEPOSIT_LIMIT';
  constructor(
    public used: number,
    public limit: number,
    public maxedToday = false,
  ) {
    super('DAILY_DEPOSIT_LIMIT');
  }
}

export class DailyCellLimitError extends Error {
  name = 'DAILY_CELL_LIMIT';
  constructor(
    public used: number,
    public limit: number,
  ) {
    super('DAILY_CELL_LIMIT');
  }

  get remaining(): number {
    return Math.max(0, this.limit - this.used);
  }
}

export class DailyDepositSumLimitError extends Error {
  name = 'DAILY_DEPOSIT_SUM_LIMIT';
  constructor(
    public amount: number,
    public depositedToday: number,
    public remainingAmount: number,
    public maxDeposit: number,
    public level: number,
  ) {
    super('DAILY_DEPOSIT_SUM_LIMIT');
  }
}

export class LevelDepositLimitError extends Error {
  name = 'LEVEL_DEPOSIT_LIMIT';
  constructor(
    public amount: number,
    public maxDeposit: number,
    public level: number,
  ) {
    super('LEVEL_DEPOSIT_LIMIT');
  }
}

export class InsufficientBalanceError extends Error {
  name = 'INSUFFICIENT_BALANCE';
  constructor(
    public available: number,
    public needed: number,
  ) {
    super('INSUFFICIENT_BALANCE');
  }

  get missing(): number {
    return Math.max(0, Math.round((this.needed - this.available) * 100) / 100);
  }
}

export class CellAlreadySavedError extends Error {
  name = 'CELL_ALREADY_SAVED';
  constructor(public cells: number[]) {
    super('CELL_ALREADY_SAVED');
  }
}

export class ClosedGoalError extends Error {
  name = 'CLOSED_GOAL';
  constructor() {
    super('CLOSED_GOAL');
  }
}

export class IntegrityError extends Error {
  name = 'INTEGRITY_ERROR';
  constructor(message = 'INTEGRITY_ERROR') {
    super(message);
  }
}
