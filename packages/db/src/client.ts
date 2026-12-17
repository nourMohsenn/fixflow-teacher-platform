import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { Pool } from 'pg';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import * as schema from './schema.js';

export type DatabaseInstance = NodePgDatabase<typeof schema> | PgliteDatabase<typeof schema>;

export interface DatabaseConnection {
  db: DatabaseInstance;
  driver: 'pg' | 'pglite';
  close: () => Promise<void>;
}

function findWorkspaceRoot(startDir: string): string {
  let current = path.resolve(startDir);
  for (let i = 0; i < 6; i++) {
    const pkgPath = path.join(current, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { workspaces?: unknown };
        if (pkg.workspaces) {
          return current;
        }
      } catch {
        // ignore parse errors
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

export interface CreateDatabaseOptions {
  databaseUrl?: string;
  pgliteDataDir?: string;
  memory?: boolean;
}

export function createDatabase(options: CreateDatabaseOptions = {}): DatabaseConnection {
  const databaseUrl = options.memory ? undefined : (options.databaseUrl ?? process.env.DATABASE_URL);

  if (databaseUrl) {
    const pool = new Pool({ connectionString: databaseUrl });
    const db = drizzlePg(pool, { schema });
    return {
      db,
      driver: 'pg',
      close: async () => {
        await pool.end();
      },
    };
  }

  if (options.memory) {
    const client = new PGlite();
    const db = drizzlePglite(client, { schema });
    return {
      db,
      driver: 'pglite',
      close: async () => {
        await client.close();
      },
    };
  }

  const rootDir = findWorkspaceRoot(process.cwd());
  const dataDir =
    options.pgliteDataDir ??
    process.env.PGLITE_DATA_DIR ??
    path.resolve(rootDir, 'data', 'pglite');

  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzlePglite(client, { schema });

  return {
    db,
    driver: 'pglite',
    close: async () => {
      await client.close();
    },
  };
}

let cachedConnection: DatabaseConnection | null = null;

export function getDatabase(): DatabaseConnection {
  if (!cachedConnection) {
    cachedConnection = createDatabase();
  }
  return cachedConnection;
}
