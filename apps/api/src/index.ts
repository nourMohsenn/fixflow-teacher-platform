import { eq } from 'drizzle-orm';
import { getDatabase, initDatabaseSchema, seedDemoTenant, tenants } from '@fixflow/db';
import { createApp } from './app.js';

async function bootstrap() {
  const port = Number(process.env.PORT ?? 4000);
  const conn = getDatabase();
  await initDatabaseSchema(conn.db);

  // Auto-seed demo tenant on first boot if empty so the demo works out of the box
  const existing = await conn.db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.slug, 'ahmed-samir'))
    .limit(1);

  if (existing.length === 0) {
    console.log('[api] No demo tenant found — seeding "ahmed-samir"...');
    await seedDemoTenant(conn.db);
  }

  const app = createApp({ db: conn.db, driver: conn.driver });
  const server = app.listen(port, () => {
    console.log(`[api] FixFlow Tech API running on http://localhost:${port} (db: ${conn.driver})`);
  });

  const shutdown = async () => {
    server.close();
    await conn.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[api] Failed to start:', err);
  process.exit(1);
});
