/**
 * Mobile BFF response DTOs — shapes built for the mobile app's screens.
 *
 * Types are derived from the core services' return values, so the BFF depends
 * on the services' contract only (never on repositories or Prisma queries).
 */
import { type accountService } from '../../services/account.service';
import { type budgetService } from '../../services/budget.service';
import { type transactionService } from '../../services/transaction.service';
import { type UserProfileResponseDto } from '../../dto/response/user.dto';

type Account = Awaited<ReturnType<typeof accountService.getUserAccounts>>[number];
type Budget = Awaited<ReturnType<typeof budgetService.getBudgetByPeriod>>;
type Transaction = Awaited<ReturnType<typeof transactionService.getTransactions>>['data'][number];

export interface TransactionTotals {
  totalIncome: number
  totalExpense: number
  incomeCount: number
  expenseCount: number
  netBalance: number
}

/** `GET /api/mobile/home` — everything the Dashboard screen shows. */
export interface MobileHomeResponseDto {
  user: UserProfileResponseDto
  /** The month shown. `month` is 0-11 (January = 0), the Budget convention. */
  period: { year: number, month: number }
  accounts: Account[]
  /** Sum of the active accounts' balances, added up in cents. */
  totalBalance: number
  /** Income/expense totals of `period`. */
  monthSummary: TransactionTotals
  /** The budget of `period`, or null when that month has none. */
  budget: Budget
  recentTransactions: Transaction[]
  /** Inputs for the app's level/XP/streak rules (computed on the device). */
  activity: {
    /** All-time totals. */
    summary: TransactionTotals
    /** Instants of the latest movements, newest first, for the daily streak. */
    recentDates: Date[]
  }
}
