import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { DatabaseInstance } from '@fixflow/db';
import { createDefaultProviders, type AppProviders } from './providers.js';
import { createAuthRouter } from './routes/auth.js';
import { createPublicRouter } from './routes/public.js';
import { createStudentRouter } from './routes/student.js';
import { createTeacherRouter } from './routes/teacher.js';
import { createParentRouter } from './routes/parent.js';

export interface CreateAppOptions {
  db: DatabaseInstance;
  driver?: 'pg' | 'pglite';
  providers?: AppProviders;
}

export function createApp(options: CreateAppOptions): Express {
  const app = express();
  const providers = options.providers ?? createDefaultProviders();
  const rawOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        const allowed = rawOrigins.some((pattern) => {
          if (pattern === '*') return true;
          if (pattern.startsWith('*.')) {
            return normalized.endsWith(pattern.slice(1));
          }
          return normalized === pattern;
        });
        callback(null, allowed);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: '@fixflow/api',
      driver: options.driver ?? 'pglite',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(options.db));
  app.use('/api/public', createPublicRouter(options.db));
  app.use('/api/student', createStudentRouter(options.db, providers));
  app.use('/api/teacher', createTeacherRouter(options.db));
  app.use('/api/parent', createParentRouter(options.db, providers));

  app.use((_req, res) => {
    res.status(404).json({ error: 'المسار المطلوب غير موجود' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const maybeErr = err as { status?: number; type?: string };
    if (err instanceof SyntaxError && (maybeErr.status === 400 || maybeErr.type === 'entity.parse.failed')) {
      res.status(400).json({ error: 'تنسيق البيانات المرسلة (JSON) غير صالح' });
      return;
    }
    console.error('[api:error]', err);
    res.status(500).json({ error: 'حدث خطأ داخلي في الخادم' });
  });

  return app;
}
