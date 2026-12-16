import { plannedEventRepository, type PlannedEventWrite } from '../repositories/plannedEvent.repository';
import { PlannedEventNotFoundError } from '../errors/DomainErrors';
import { toCents } from '../utils/money';
import { type CreatePlannedEventDto, type UpdatePlannedEventDto } from '../dto/request/plannedEvent.dto';
import { toPlannedEventResponse, type PlannedEventResponseDto } from '../dto/response/plannedEvent.dto';

/** `YYYY-MM-DD` → Date at UTC midnight (matches a Postgres DATE column). */
export const parseCalendarDay = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/** Empty or whitespace-only notes are stored as null. */
const normalizeNote = (note: string | null | undefined): string | null =>
  note === undefined || note === null || note.trim() === '' ? null : note.trim();

/** Request fields → columns. Only fields present in `dto` are written. */
export const toPlannedEventWrite = (dto: UpdatePlannedEventDto): PlannedEventWrite => {
  const data: PlannedEventWrite = {};
  if (dto.title !== undefined) data.title = dto.title.trim();
  if (dto.type !== undefined) data.type = dto.type;
  if (dto.amount !== undefined) data.amountCents = toCents(dto.amount);
  if (dto.date !== undefined) data.date = parseCalendarDay(dto.date);
  if (dto.repeat !== undefined) data.repeat = dto.repeat;
  if (dto.note !== undefined) data.note = normalizeNote(dto.note);
  return data;
};

export class PlannedEventService {
  async list (userId: string): Promise<PlannedEventResponseDto[]> {
    const events = await plannedEventRepository.findByUser(userId);
    return events.map(toPlannedEventResponse);
  }

  async create (userId: string, dto: CreatePlannedEventDto): Promise<PlannedEventResponseDto> {
    const created = await plannedEventRepository.createForUser(userId, {
      title: dto.title.trim(),
      type: dto.type,
      amountCents: toCents(dto.amount),
      date: parseCalendarDay(dto.date),
      repeat: dto.repeat ?? 'none',
      note: normalizeNote(dto.note)
    });
    return toPlannedEventResponse(created);
  }

  async update (id: string, userId: string, dto: UpdatePlannedEventDto): Promise<PlannedEventResponseDto> {
    const updated = await plannedEventRepository.updateByIdAndUser(id, userId, toPlannedEventWrite(dto));
    if (!updated) throw new PlannedEventNotFoundError();
    return toPlannedEventResponse(updated);
  }

  async remove (id: string, userId: string): Promise<void> {
    const deleted = await plannedEventRepository.deleteByIdAndUser(id, userId);
    if (!deleted) throw new PlannedEventNotFoundError();
  }
}

export const plannedEventService = new PlannedEventService();
