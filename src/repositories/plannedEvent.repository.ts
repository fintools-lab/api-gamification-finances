import { type PlannedEvent, type Prisma } from '@prisma/client';
import prisma from '../config/database';
import { BaseRepository } from './base.repository';

/** Columns a service may write. Money is cents; `date` a UTC-midnight Date. */
export interface PlannedEventWrite {
  title?: string;
  type?: string;
  amountCents?: number;
  date?: Date;
  repeat?: string;
  note?: string | null;
}

export class PlannedEventRepository extends BaseRepository<PlannedEvent> {
  constructor () {
    super('plannedEvent');
  }

  /** All of a user's events, earliest first. */
  async findByUser (userId: string): Promise<PlannedEvent[]> {
    return await prisma.plannedEvent.findMany({
      where: { userId },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }]
    });
  }

  async findByIdAndUser (id: string, userId: string): Promise<PlannedEvent | null> {
    return await prisma.plannedEvent.findFirst({ where: { id, userId } });
  }

  async createForUser (userId: string, data: Required<Omit<PlannedEventWrite, 'note'>> & { note: string | null }): Promise<PlannedEvent> {
    return await prisma.plannedEvent.create({ data: { userId, ...data } });
  }

  /** Updates only the whitelisted columns; null when not found or not owned. */
  async updateByIdAndUser (id: string, userId: string, data: PlannedEventWrite): Promise<PlannedEvent | null> {
    const update: Prisma.PlannedEventUpdateManyMutationInput = {};
    if (data.title !== undefined) update.title = data.title;
    if (data.type !== undefined) update.type = data.type;
    if (data.amountCents !== undefined) update.amountCents = data.amountCents;
    if (data.date !== undefined) update.date = data.date;
    if (data.repeat !== undefined) update.repeat = data.repeat;
    if (data.note !== undefined) update.note = data.note;

    const { count } = await prisma.plannedEvent.updateMany({ where: { id, userId }, data: update });
    return count === 0 ? null : await this.findByIdAndUser(id, userId);
  }

  async deleteByIdAndUser (id: string, userId: string): Promise<boolean> {
    const { count } = await prisma.plannedEvent.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}

export const plannedEventRepository = new PlannedEventRepository();
