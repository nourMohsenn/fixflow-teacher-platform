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
  const allowedOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:3000';

  app.use(
    cors({
      origin: allowedOrigin,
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
    console.error('[api:error]', err);
    res.status(500).json({ error: 'حدث خطأ داخلي في الخادم' });
  });

  return app;
}
