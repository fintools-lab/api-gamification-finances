import { type Request, type Response, type NextFunction } from 'express';
import { plannedEventService } from '../services/plannedEvent.service';
import { type CreatePlannedEventDto, type UpdatePlannedEventDto } from '../dto/request/plannedEvent.dto';
import { type AuthUser } from '../types';

type AuthedRequest<B = unknown> = Request<Record<string, string>, unknown, B> & { user?: AuthUser };

export class PlannedEventController {
  async list (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await plannedEventService.list(req.user!.userId);
      res.status(200).json({ success: true, data, message: 'Planned events retrieved successfully' });
    } catch (error) {
      next(error);
    }
  }

  async create (req: AuthedRequest<CreatePlannedEventDto>, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await plannedEventService.create(req.user!.userId, req.body);
      res.status(201).json({ success: true, data, message: 'Planned event created successfully' });
    } catch (error) {
      next(error);
    }
  }

  async update (req: AuthedRequest<UpdatePlannedEventDto>, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const data = await plannedEventService.update(id, req.user!.userId, req.body);
      res.status(200).json({ success: true, data, message: 'Planned event updated successfully' });
    } catch (error) {
      next(error);
    }
  }

  async remove (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      await plannedEventService.remove(id, req.user!.userId);
      res.status(200).json({ success: true, message: 'Planned event deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}

export const plannedEventController = new PlannedEventController();
