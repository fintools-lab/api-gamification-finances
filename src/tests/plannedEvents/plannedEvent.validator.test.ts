import { describe, it, expect } from 'vitest';
import { validationResult } from 'express-validator';
import { createPlannedEventValidation, updatePlannedEventValidation } from '../../validators/plannedEvent.validator';

const invalidFields = async (chains: typeof createPlannedEventValidation, body: unknown): Promise<string[]> => {
  const req = { body } as never;
  for (const chain of chains) await chain.run(req);
  return validationResult(req).array().map((e) => (e.type === 'field' ? e.path : e.type));
};

const valid = { title: 'Aguinaldo', type: 'income', amount: 15000, date: '2026-12-20' };

describe('planned event validation', () => {
  it('accepts a complete event', async () => {
    expect(await invalidFields(createPlannedEventValidation, { ...valid, repeat: 'yearly', note: 'Half in Dec' })).toEqual([]);
  });

  it('requires title, type, amount and date on create', async () => {
    expect((await invalidFields(createPlannedEventValidation, {})).sort()).toEqual(['amount', 'date', 'title', 'type']);
  });

  it('rejects zero/negative amounts, unknown types and repeats', async () => {
    expect(await invalidFields(createPlannedEventValidation, { ...valid, amount: 0 })).toEqual(['amount']);
    expect(await invalidFields(createPlannedEventValidation, { ...valid, type: 'transfer' })).toEqual(['type']);
    expect(await invalidFields(createPlannedEventValidation, { ...valid, repeat: 'monthly' })).toEqual(['repeat']);
  });

  it('accepts only real calendar days as YYYY-MM-DD', async () => {
    for (const date of ['2026-02-30', '2026-12-20T10:00:00Z', '20/12/2026', 'tomorrow']) {
      expect(await invalidFields(createPlannedEventValidation, { ...valid, date })).toEqual(['date']);
    }
    expect(await invalidFields(createPlannedEventValidation, { ...valid, date: '2028-02-29' })).toEqual([]);
  });

  it('allows partial updates and clearing the note', async () => {
    expect(await invalidFields(updatePlannedEventValidation, { amount: 99.9 })).toEqual([]);
    expect(await invalidFields(updatePlannedEventValidation, { note: null })).toEqual([]);
    expect(await invalidFields(updatePlannedEventValidation, { title: '   ' })).toEqual(['title']);
  });
});
