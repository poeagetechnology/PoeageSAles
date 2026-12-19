import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const dealsRouter = Router();
dealsRouter.use(requireAuth);
dealsRouter.get('/', async (req, res, next) => {
  try {
    const items = await prisma.deal.findMany({
      where: { organizationId: req.auth!.organizationId },
      include: { lead: { select: { id: true, title: true } }, owner: { select: { id: true, name: true } } },
      orderBy: { updatedAt: 'desc' }, take: 100,
    });
    return res.json({ items });
  } catch (e) { return next(e); }
});
dealsRouter.post('/', async (req, res, next) => {
  try {
    const input = z.object({
      title: z.string().min(2).max(180), value: z.number().positive(),
      leadId: z.string().optional(), status: z.enum(['OPEN','WON','LOST']).optional(),
      expectedCloseAt: z.string().datetime().optional(),
    }).parse(req.body);
    if (input.leadId) {
      const lead = await prisma.lead.findFirst({ where: { id: input.leadId, organizationId: req.auth!.organizationId } });
      if (!lead) return res.status(400).json({ error: 'Lead not found in this organization' });
    }
    const item = await prisma.deal.create({ data: {
      organizationId: req.auth!.organizationId, ownerId: req.auth!.userId, title: input.title,
      value: input.value, leadId: input.leadId, status: input.status,
      expectedCloseAt: input.expectedCloseAt ? new Date(input.expectedCloseAt) : undefined,
    }});
    return res.status(201).json(item);
  } catch (e) { return next(e); }
});
