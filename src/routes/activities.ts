import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const activitiesRouter = Router();
activitiesRouter.use(requireAuth);
activitiesRouter.get('/', async (req, res, next) => {
  try {
    const items = await prisma.activity.findMany({
      where: { organizationId: req.auth!.organizationId },
      include: { lead: { select: { id: true, title: true } }, user: { select: { id: true, name: true } } },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }], take: 100,
    });
    return res.json({ items });
  } catch (e) { return next(e); }
});
activitiesRouter.post('/', async (req, res, next) => {
  try {
    const input = z.object({
      leadId: z.string().optional(), type: z.enum(['CALL','EMAIL','WHATSAPP','MEETING','DEMO','NOTE','FOLLOW_UP']),
      subject: z.string().min(2).max(180), details: z.string().max(5000).optional(),
      dueAt: z.string().datetime().optional(),
    }).parse(req.body);
    if (input.leadId) {
      const lead = await prisma.lead.findFirst({ where: { id: input.leadId, organizationId: req.auth!.organizationId } });
      if (!lead) return res.status(400).json({ error: 'Lead not found in this organization' });
    }
    const item = await prisma.activity.create({ data: {
      organizationId: req.auth!.organizationId, userId: req.auth!.userId, leadId: input.leadId,
      type: input.type, subject: input.subject, details: input.details, dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
    }});
    return res.status(201).json(item);
  } catch (e) { return next(e); }
});
