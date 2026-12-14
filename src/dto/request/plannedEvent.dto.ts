/** Kinds of planned event; feeds both the type and the validators. */
export const PLANNED_EVENT_TYPES = ['income', 'expense'] as const;
export type PlannedEventType = typeof PLANNED_EVENT_TYPES[number];

/** `yearly` repeats on the same day every year from `date` on. */
export const PLANNED_EVENT_REPEATS = ['none', 'yearly'] as const;
export type PlannedEventRepeat = typeof PLANNED_EVENT_REPEATS[number];

export interface CreatePlannedEventDto {
  title: string;
  type: PlannedEventType;
  /** Decimal currency units (pesos), > 0. Stored as integer cents. */
  amount: number;
  /** Calendar day, `YYYY-MM-DD`. */
  date: string;
  repeat?: PlannedEventRepeat;
  note?: string | null;
}

export type UpdatePlannedEventDto = Partial<CreatePlannedEventDto>;
