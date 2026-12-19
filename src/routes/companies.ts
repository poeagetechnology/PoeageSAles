import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const companiesRouter = Router();
companiesRouter.use(requireAuth);
const schema = z.object({
  name: z.string().min(2).max(180), industry: z.string().max(120).optional(),
  website: z.string().url().optional(), phone: z.string().max(30).optional(),
  email: z.string().email().optional(), address: z.string().max(300).optional(),
  city: z.string().max(100).optional(), state: z.string().max(100).optional(),
  pincode: z.string().max(12).optional(), notes: z.string().max(5000).optional(),
});
companiesRouter.get('/', async (req, res, next) => {
  try {
    const items = await prisma.company.findMany({
      where: { organizationId: req.auth!.organizationId,
        ...(typeof req.query.q === 'string' ? { name: { contains: req.query.q, mode: 'insensitive' } } : {}) },
      orderBy: { name: 'asc' }, take: 100,
    });
    return res.json({ items });
  } catch (e) { return next(e); }
});
companiesRouter.post('/', async (req, res, next) => {
  try {
    const input = schema.parse(req.body);
    const item = await prisma.company.create({ data: { ...input, organizationId: req.auth!.organizationId } });
    return res.status(201).json(item);
  } catch (e) { return next(e); }
});
