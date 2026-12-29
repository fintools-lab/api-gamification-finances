/**
 * Mobile BFF response DTOs — shapes built for the mobile app's screens.
 * Each one aggregates data the generic endpoints already serve, so the phone
 * makes one request per screen instead of several.
 */
import { type Account } from '@prisma/client';
import { type EnhancedBudget } from '../../repositories/budget.repository';
import { type EnhancedTransaction } from '../../repositories/transaction.repository';
import { type UserProfileResponseDto } from './user.dto';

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
  budget: EnhancedBudget | null
  recentTransactions: EnhancedTransaction[]
  /** Inputs for the app's level/XP/streak rules (computed on the device). */
  activity: {
    /** All-time totals. */
    summary: TransactionTotals
    /** Instants of the latest movements, newest first, for the daily streak. */
    recentDates: Date[]
  }
}

export interface TransactionTotals {
  totalIncome: number
  totalExpense: number
  incomeCount: number
  expenseCount: number
  netBalance: number
}
