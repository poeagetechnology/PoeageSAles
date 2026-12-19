import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Validation failed', details: err.flatten() });
  }
  if (err?.code === 'P2002') return res.status(409).json({ error: 'A record with this value already exists' });
  if (err?.code === 'P2025') return res.status(404).json({ error: 'Record not found' });
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
};
