import { type Account } from '@prisma/client';
import { accountService } from './account.service';
import { budgetService } from './budget.service';
import { transactionService } from './transaction.service';
import { userService } from './user.service';
import { budgetPeriodOf } from './budgetPeriod';
import { transactionRepository } from '../repositories/transaction.repository';
import { fromCents } from '../utils/money';
import { type MobileHomeResponseDto } from '../dto/response/mobile.dto';

/** How many latest movements the Dashboard lists. */
export const MOBILE_RECENT_TRANSACTIONS = 5;
/** How many latest movement dates feed the streak (plenty for a daily streak). */
export const MOBILE_ACTIVITY_DATES = 100;

/** Active accounts only, summed in cents so the total is exact. */
export const totalActiveBalance = (accounts: Account[]): number =>
  fromCents(accounts.filter((a) => a.isActive).reduce((sum, a) => sum + a.balanceCents, 0));

/**
 * Mobile BFF: composes screen-sized responses for the mobile app from the
 * existing services. It holds no business rules of its own — those stay in
 * the services it calls, shared with the web app.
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
      transactionRepository.findRecentDates(userId, MOBILE_ACTIVITY_DATES)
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
