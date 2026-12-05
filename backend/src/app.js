import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { randomUUID } from 'crypto';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import routes from './routes/index.js';

export const app = express();
app.set('trust proxy', 1);

// 1. Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

// 2. Observability + request context
app.use((req, _res, next) => { req.id = randomUUID(); next(); });
morgan.token('id', (req) => req.id);
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// 3. Compression
app.use(compression());

// 4. Webhook FIRST — raw body
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));

// 5. Parsers
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// 6. Rate limiting
app.use('/api', rateLimit({ windowMs: 15 * 60_000, max: 300 }));

// 7. Static
app.use('/uploads', express.static(path.resolve('./uploads'), { maxAge: '7d', index: false }));

// 8. Health
app.get('/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));

// 9. Routes
app.use('/api', routes);

// 10. Errors
app.use(notFound);
app.use(errorHandler);
