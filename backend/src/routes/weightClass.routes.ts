import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import * as svc from '../services/weightClass.service';

const router = Router();

const bodySchema = z.object({
  name: z.string({ message: 'Ime je obvezno.' }).min(1, 'Ime je obvezno.'),
  minWeight: z.number({ message: 'Minimalna teža mora biti število.' }).positive('Minimalna teža mora biti večja od 0.'),
  maxWeight: z.number({ message: 'Maksimalna teža mora biti število.' }).positive('Maksimalna teža mora biti večja od 0.'),
}).refine((d) => d.maxWeight > d.minWeight, {
  message: 'Maksimalna teža mora biti večja od minimalne.',
});

// GET /weight-classes – javno
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    res.json(await svc.getAll());
  } catch (e) {
    const err = e as { status?: number; message?: string };
    res.status(500).json({ message: err.message });
  }
});

// POST /weight-classes – samo admin
router.post('/', authenticate, requireRole(Role.admin), async (req: Request, res: Response): Promise<void> => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.errors[0].message });
    return;
  }
  try {
    const wc = await svc.create(parsed.data.name, parsed.data.minWeight, parsed.data.maxWeight);
    res.status(201).json(wc);
  } catch (e) {
    const err = e as { status?: number; message?: string };
    res.status(err.status ?? 500).json({ message: err.message });
  }
});

// PUT /weight-classes/:id – samo admin
router.put('/:id', authenticate, requireRole(Role.admin), async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.errors[0].message });
    return;
  }
  try {
    const wc = await svc.update(id, parsed.data.name, parsed.data.minWeight, parsed.data.maxWeight);
    res.json(wc);
  } catch (e) {
    const err = e as { status?: number; message?: string };
    res.status(err.status ?? 500).json({ message: err.message });
  }
});

// DELETE /weight-classes/:id – samo admin
router.delete('/:id', authenticate, requireRole(Role.admin), async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id);
  try {
    await svc.remove(id);
    res.status(204).send();
  } catch (e) {
    const err = e as { status?: number; message?: string };
    res.status(err.status ?? 500).json({ message: err.message });
  }
});

export default router;
