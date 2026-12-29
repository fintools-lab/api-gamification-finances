import { type Request, type Response, type NextFunction } from 'express';
import { mobileService } from '../services/mobile.service';
import { type AuthUser } from '../types';

type AuthedRequest = Request & { user?: AuthUser };

/**
 * Mobile BFF controller: one method per mobile screen. Shapes the HTTP
 * response only; the data comes from `mobileService`.
 */
export class MobileController {
  async home (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { year, month } = req.query as { year?: string, month?: string };
      // The validator guarantees both or neither.
      const period = year !== undefined && month !== undefined
        ? { year: Number(year), month: Number(month) }
        : undefined;
      const data = await mobileService.getHome(req.user!.userId, period);
      res.status(200).json({ success: true, data, message: 'Home retrieved successfully' });
    } catch (error) {
      next(error);
    }
  }
}

export const mobileController = new MobileController();
