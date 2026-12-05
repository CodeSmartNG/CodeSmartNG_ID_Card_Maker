// backend/src/config/database.js
import { PrismaClient } from '@prisma/client';
import { logger } from './logger.js'; // 👈 Use your custom logger

// Prevent multiple instances of Prisma Client in development
const globalForPrisma = globalThis;

const prismaConfig = {
  log: process.env.NODE_ENV === 'development'
    ? [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'warn' },
      ]
    : [
        { emit: 'event', level: 'error' },
      ],
};

export const prisma =
  globalForPrisma.prisma || new PrismaClient(prismaConfig);

/* ── Query logging (with slow query detection) ── */
if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    // Warn if any query takes longer than 200ms
    if (e.duration > 200) {
      logger.warn(`Slow Query (${e.duration}ms)`, {
        query: e.query,
        params: e.params,
      });
    } else {
      logger.debug(`Query (${e.duration}ms)`, { query: e.query });
    }
  });
}

prisma.$on('error', (e) => {
  logger.error('Prisma Error', { message: e.message, target: e.target });
});

prisma.$on('warn', (e) => {
  logger.warn('Prisma Warning', { message: e.message, target: e.target });
});

/* ── Graceful shutdown ── */
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}, disconnecting Prisma...`);
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

/* ── Dev hot-reload cache ── */
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
