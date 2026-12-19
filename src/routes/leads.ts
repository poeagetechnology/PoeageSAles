import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const leadsRouter = Router();
leadsRouter.use(requireAuth);

const createSchema = z.object({
  title: z.string().min(2).max(180),
  companyId: z.string().optional(),
  assignedToId: z.string().optional(),
  source: z.string().max(100).optional(),
  status: z.enum(['NEW','CONTACTED','QUALIFIED','DEMO_SCHEDULED','PROPOSAL_SENT','NEGOTIATION','WON','LOST','ON_HOLD']).optional(),
  score: z.number().int().min(0).max(100).optional(),
  estimatedValue: z.number().nonnegative().optional(),
  nextFollowUpAt: z.string().datetime().optional(),
  notes: z.string().max(5000).optional(),
});

leadsRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const where = {
      organizationId: req.auth!.organizationId,
      ...(status ? { status: status as any } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: 'insensitive' as const } }, { company: { name: { contains: q, mode: 'insensitive' as const } } }] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.lead.findMany({ where, include: { company: true, assignedTo: { select: { id: true, name: true, email: true } } }, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.lead.count({ where }),
    ]);
    return res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (e) { return next(e); }
});

leadsRouter.post('/', async (req, res, next) => {
  try {
    const input = createSchema.parse(req.body);
    if (input.companyId) {
      const company = await prisma.company.findFirst({ where: { id: input.companyId, organizationId: req.auth!.organizationId } });
      if (!company) return res.status(400).json({ error: 'Company not found in this organization' });
    }
    const item = await prisma.lead.create({
      data: {
        organizationId: req.auth!.organizationId,
        title: input.title,
        companyId: input.companyId,
        assignedToId: input.assignedToId,
        source: input.source,
        status: input.status,
        score: input.score,
        estimatedValue: input.estimatedValue,
        nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : undefined,
        notes: input.notes,
      },
      include: { company: true },
    });
    return res.status(201).json(item);
  } catch (e) { return next(e); }
});

leadsRouter.get('/:id', async (req, res, next) => {
  try {
    const item = await prisma.lead.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
      include: { company: true, contacts: true, activities: { orderBy: { createdAt: 'desc' } }, deals: true },
    });
    return item ? res.json(item) : res.status(404).json({ error: 'Lead not found' });
  } catch (e) { return next(e); }
});

leadsRouter.patch('/:id', async (req, res, next) => {
  try {
    const input = createSchema.partial().parse(req.body);
    const exists = await prisma.lead.findFirst({ where: { id: req.params.id, organizationId: req.auth!.organizationId } });
    if (!exists) return res.status(404).json({ error: 'Lead not found' });
    const item = await prisma.lead.update({
      where: { id: req.params.id },
      data: { ...input, nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : undefined },
    });
    return res.json(item);
  } catch (e) { return next(e); }
});

leadsRouter.delete('/:id', async (req, res, next) => {
  try {
    const exists = await prisma.lead.findFirst({ where: { id: req.params.id, organizationId: req.auth!.organizationId } });
    if (!exists) return res.status(404).json({ error: 'Lead not found' });
    await prisma.lead.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (e) { return next(e); }
});
