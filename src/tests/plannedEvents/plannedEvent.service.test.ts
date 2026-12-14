import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { PlannedEvent } from '@prisma/client';
import { PlannedEventService, toPlannedEventWrite, parseCalendarDay } from '../../services/plannedEvent.service';
import { plannedEventRepository } from '../../repositories/plannedEvent.repository';
import { PlannedEventNotFoundError } from '../../errors/DomainErrors';

vi.mock('../../repositories/plannedEvent.repository', () => ({
  plannedEventRepository: {
    findByUser: vi.fn(),
    createForUser: vi.fn(),
    updateByIdAndUser: vi.fn(),
    deleteByIdAndUser: vi.fn()
  }
}));
vi.mock('../../config/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() }
}));

const service = new PlannedEventService();
const NOW = new Date('2026-12-14T12:00:00Z');
const row = (overrides: Partial<PlannedEvent> = {}): PlannedEvent => ({
  id: 'e1',
  userId: 'u1',
  title: 'Aguinaldo',
  type: 'income',
  amountCents: 1500050,
  date: parseCalendarDay('2026-12-20'),
  repeat: 'none',
  note: null,
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides
});

beforeEach(() => vi.clearAllMocks());

describe('toPlannedEventWrite', () => {
  it('stores money as exact cents and the date as UTC midnight', () => {
    const data = toPlannedEventWrite({ amount: 1500.5, date: '2026-03-03' });
    expect(data.amountCents).toBe(150050);
    expect(data.date?.toISOString()).toBe('2026-03-03T00:00:00.000Z');
  });

  it('writes only the fields that were sent', () => {
    expect(toPlannedEventWrite({ title: '  Bonus ' })).toEqual({ title: 'Bonus' });
  });

  it('turns an empty note into null', () => {
    expect(toPlannedEventWrite({ note: '   ' }).note).toBeNull();
    expect(toPlannedEventWrite({ note: null }).note).toBeNull();
  });
});

describe('PlannedEventService', () => {
  it('lists events in the API shape (decimal amount, date-only, no userId)', async () => {
    vi.mocked(plannedEventRepository.findByUser).mockResolvedValue([row()]);
    const [event] = await service.list('u1');
    expect(event).toMatchObject({ id: 'e1', amount: 15000.5, date: '2026-12-20', repeat: 'none' });
    expect(event).not.toHaveProperty('userId');
    expect(event).not.toHaveProperty('amountCents');
  });

  it('creates with repeat "none" by default', async () => {
    vi.mocked(plannedEventRepository.createForUser).mockImplementation(async (_u, data) => row({ ...data }));
    await service.create('u1', { title: "Mom's birthday", type: 'expense', amount: 1500, date: '2026-03-03' });
    expect(plannedEventRepository.createForUser).toHaveBeenCalledWith('u1', {
      title: "Mom's birthday",
      type: 'expense',
      amountCents: 150000,
      date: parseCalendarDay('2026-03-03'),
      repeat: 'none',
      note: null
    });
  });

  it("404s when updating someone else's (or an unknown) event", async () => {
    vi.mocked(plannedEventRepository.updateByIdAndUser).mockResolvedValue(null);
    await expect(service.update('e1', 'u2', { title: 'x' })).rejects.toBeInstanceOf(PlannedEventNotFoundError);
  });

  it('scopes updates and deletes to the user', async () => {
    vi.mocked(plannedEventRepository.updateByIdAndUser).mockResolvedValue(row({ repeat: 'yearly' }));
    await service.update('e1', 'u1', { repeat: 'yearly' });
    expect(plannedEventRepository.updateByIdAndUser).toHaveBeenCalledWith('e1', 'u1', { repeat: 'yearly' });

    vi.mocked(plannedEventRepository.deleteByIdAndUser).mockResolvedValue(false);
    await expect(service.remove('e1', 'u2')).rejects.toBeInstanceOf(PlannedEventNotFoundError);
    expect(plannedEventRepository.deleteByIdAndUser).toHaveBeenCalledWith('e1', 'u2');
  });
});
