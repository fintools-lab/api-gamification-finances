import { type PlannedEvent } from '@prisma/client';
import { fromCents } from '../../utils/money';
import { type PlannedEventRepeat, type PlannedEventType } from '../request/plannedEvent.dto';

export interface PlannedEventResponseDto {
  id: string;
  title: string;
  type: PlannedEventType;
  amount: number;
  /** `YYYY-MM-DD` */
  date: string;
  repeat: PlannedEventRepeat;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Row → API shape: decimal amount, date-only string, no userId/cents. */
export const toPlannedEventResponse = (event: PlannedEvent): PlannedEventResponseDto => ({
  id: event.id,
  title: event.title,
  type: event.type as PlannedEventType,
  amount: fromCents(event.amountCents),
  date: event.date.toISOString().slice(0, 10),
  repeat: event.repeat as PlannedEventRepeat,
  note: event.note,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt
});
