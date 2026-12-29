import { describe, it, expect } from 'vitest';
import { validationResult } from 'express-validator';
import { mobileHomeValidation } from '../../validators/mobile.validator';

const invalidFields = async (query: Record<string, string>): Promise<string[]> => {
  const req = { query } as never;
  for (const chain of mobileHomeValidation) await chain.run(req);
  return validationResult(req).array().map((e) => (e.type === 'field' ? e.path : e.type));
};

describe('mobile home validation', () => {
  it('accepts no period (current month) or a full year + month', async () => {
    expect(await invalidFields({})).toEqual([]);
    expect(await invalidFields({ year: '2026', month: '0' })).toEqual([]);
    expect(await invalidFields({ year: '2026', month: '11' })).toEqual([]);
  });

  it('requires year and month together', async () => {
    expect(await invalidFields({ year: '2026' })).toEqual(['year']);
    expect(await invalidFields({ month: '3' })).toEqual(['month']);
  });

  it('uses the 0-11 month convention and a sane year range', async () => {
    expect(await invalidFields({ year: '2026', month: '12' })).toEqual(['month']);
    expect(await invalidFields({ year: '1999', month: '1' })).toEqual(['year']);
    expect(await invalidFields({ year: 'abc', month: '1' })).toEqual(['year']);
  });
});
