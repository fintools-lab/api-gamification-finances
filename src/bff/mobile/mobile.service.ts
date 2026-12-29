import { accountService } from '../../services/account.service';
import { budgetService } from '../../services/budget.service';
import { transactionService } from '../../services/transaction.service';
import { userService } from '../../services/user.service';
import { budgetPeriodOf } from '../../services/budgetPeriod';
import { fromCents } from '../../utils/money';
import { type MobileHomeResponseDto } from './mobile.dto';

/** How many latest movements the Dashboard lists. */
export const MOBILE_RECENT_TRANSACTIONS = 5;
/** How many latest movement dates feed the streak (plenty for a daily streak). */
export const MOBILE_ACTIVITY_DATES = 100;

/** Active accounts only, summed in cents so the total is exact. */
export const totalActiveBalance = (
  accounts: Array<{ isActive: boolean, balanceCents: number }>
): number =>
  fromCents(accounts.filter((a) => a.isActive).reduce((sum, a) => sum + a.balanceCents, 0));

/**
 * Mobile BFF service: composes screen-sized responses for the mobile app.
 *
 * It only calls core services (never repositories or Prisma) and holds no
 * business rules of its own — those stay in the core, shared with the web app.
 */
export class MobileService {
  /**
   * Everything the Dashboard shows, in one round trip. `period.month` is 0-11;
   * without a period it's the current month in the user's local time zone.
   */
  async getHome (
    userId: string,
    period?: { year: number, month: number },
    now: Date = new Date()
  ): Promise<MobileHomeResponseDto> {
    const { year, month } = period ?? budgetPeriodOf(now);

    const [user, accounts, monthly, budget, recent, summary, recentDates] = await Promise.all([
      userService.getUserProfile(userId),
      accountService.getUserAccounts(userId),
      // The summary endpoint takes a 1-12 month.
      transactionService.getMonthlySummary(userId, year, month + 1),
      budgetService.getBudgetByPeriod(userId, year, month),
      transactionService.getTransactions(userId, {}, 1, MOBILE_RECENT_TRANSACTIONS),
      transactionService.getFinancialSummary(userId),
      transactionService.getRecentActivityDates(userId, MOBILE_ACTIVITY_DATES)
    ]);

    // Drop the summary's own 1-12 year/month: `period` is the one source.
    const { year: _y, month: _m, ...monthSummary } = monthly;

    return {
      user,
      period: { year, month },
      accounts,
      totalBalance: totalActiveBalance(accounts),
      monthSummary,
      budget,
      recentTransactions: recent.data,
      activity: { summary, recentDates }
    };
  }
}

export const mobileService = new MobileService();
