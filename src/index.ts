import 'dotenv/config';
import { app } from './app';
import { prisma } from './lib/prisma';

const port = Number(process.env.PORT || 3000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters');
}
const server = app.listen(port, () => {
  console.log(`Poeage Sales API listening on port ${port}`);
});
async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
