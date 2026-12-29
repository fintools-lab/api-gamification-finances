import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Account } from '@prisma/client';
import { MobileService, totalActiveBalance, MOBILE_RECENT_TRANSACTIONS, MOBILE_ACTIVITY_DATES } from '../../services/mobile.service';
import { accountService } from '../../services/account.service';
import { budgetService } from '../../services/budget.service';
import { transactionService } from '../../services/transaction.service';
import { userService } from '../../services/user.service';
import { transactionRepository } from '../../repositories/transaction.repository';
import { UserNotFoundError } from '../../errors/AuthErrors';

vi.mock('../../services/account.service', () => ({ accountService: { getUserAccounts: vi.fn() } }));
vi.mock('../../services/budget.service', () => ({ budgetService: { getBudgetByPeriod: vi.fn() } }));
vi.mock('../../services/user.service', () => ({ userService: { getUserProfile: vi.fn() } }));
vi.mock('../../services/transaction.service', () => ({
  transactionService: { getMonthlySummary: vi.fn(), getTransactions: vi.fn(), getFinancialSummary: vi.fn() }
}));
vi.mock('../../repositories/transaction.repository', () => ({ transactionRepository: { findRecentDates: vi.fn() } }));
vi.mock('../../config/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() }
}));

const service = new MobileService();
const NOW = new Date('2026-12-28T18:00:00Z');

const account = (overrides: Partial<Account> = {}): Account => ({
  id: 'a1',
  userId: 'u1',
  name: 'Nómina',
  type: 'checking',
  balance: 0,
  balanceCents: 0,
  currency: 'MXN',
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides
} as Account);

const totals = { totalIncome: 100, totalExpense: 40, incomeCount: 1, expenseCount: 2, netBalance: 60 };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(userService.getUserProfile).mockResolvedValue({ id: 'u1', email: 'a@b.c', name: 'A' } as never);
  vi.mocked(accountService.getUserAccounts).mockResolvedValue([account({ balanceCents: 1010 })]);
  vi.mocked(transactionService.getMonthlySummary).mockImplementation(async (_u, year, month) => ({ year, month, ...totals }));
  vi.mocked(budgetService.getBudgetByPeriod).mockResolvedValue(null);
  vi.mocked(transactionService.getTransactions).mockResolvedValue({ data: [{ id: 't1' }], total: 1, page: 1, totalPages: 1 } as never);
  vi.mocked(transactionService.getFinancialSummary).mockResolvedValue(totals);
  vi.mocked(transactionRepository.findRecentDates).mockResolvedValue([NOW]);
});

describe('totalActiveBalance', () => {
  it('adds active accounts in cents (no float drift) and skips inactive ones', () => {
    const accounts = [
      account({ balanceCents: 10 }), // 0.10
      account({ balanceCents: 20 }), // 0.20
      account({ balanceCents: 999999, isActive: false })
    ];
    expect(totalActiveBalance(accounts)).toBe(0.3);
    expect(totalActiveBalance([])).toBe(0);
  });
});

describe('MobileService.getHome', () => {
  it('defaults to the current month in local time (0-11) and asks the summary for 1-12', async () => {
    // 2027-01-01 03:00 UTC is still 31 Dec 2026 in Cancun (UTC-5).
    const home = await service.getHome('u1', undefined, new Date('2027-01-01T03:00:00Z'));
    expect(home.period).toEqual({ year: 2026, month: 11 });
    expect(transactionService.getMonthlySummary).toHaveBeenCalledWith('u1', 2026, 12);
    expect(budgetService.getBudgetByPeriod).toHaveBeenCalledWith('u1', 2026, 11);
  });

  it('uses the requested period', async () => {
    const home = await service.getHome('u1', { year: 2025, month: 0 }, NOW);
    expect(home.period).toEqual({ year: 2025, month: 0 });
    expect(transactionService.getMonthlySummary).toHaveBeenCalledWith('u1', 2025, 1);
    expect(budgetService.getBudgetByPeriod).toHaveBeenCalledWith('u1', 2025, 0);
  });

  it('scopes every read to the caller', async () => {
    await service.getHome('u1', undefined, NOW);
    expect(userService.getUserProfile).toHaveBeenCalledWith('u1');
    expect(accountService.getUserAccounts).toHaveBeenCalledWith('u1');
    expect(transactionService.getTransactions).toHaveBeenCalledWith('u1', {}, 1, MOBILE_RECENT_TRANSACTIONS);
    expect(transactionService.getFinancialSummary).toHaveBeenCalledWith('u1');
    expect(transactionRepository.findRecentDates).toHaveBeenCalledWith('u1', MOBILE_ACTIVITY_DATES);
  });

  it('assembles the screen payload without the summary\'s own 1-12 month', async () => {
    const home = await service.getHome('u1', undefined, NOW);
    expect(home.monthSummary).toEqual(totals);
    expect(home.monthSummary).not.toHaveProperty('month');
    expect(home.totalBalance).toBe(10.1);
    expect(home.budget).toBeNull();
    expect(home.recentTransactions).toEqual([{ id: 't1' }]);
    expect(home.activity).toEqual({ summary: totals, recentDates: [NOW] });
  });

  it('propagates typed errors from the services it composes', async () => {
    vi.mocked(userService.getUserProfile).mockRejectedValue(new UserNotFoundError());
    await expect(service.getHome('u1', undefined, NOW)).rejects.toBeInstanceOf(UserNotFoundError);
  });
});
