import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export async function isolatedDb(
  beforeMigration?: (name: string, db: PGlite) => Promise<void>,
) {
  const directory = join(__dirname, '../prisma/migrations');
  const db = await PGlite.create();
  const socket = new PGLiteSocketServer({
    db,
    host: '127.0.0.1',
    port: 0,
    maxConnections: 20,
  });
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const migrations = entries
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => name)
      .sort();
    for (const name of migrations) {
      await beforeMigration?.(name, db);
      await db.exec(
        await readFile(join(directory, name, 'migration.sql'), 'utf8'),
      );
    }
    await socket.start();
  } catch (error) {
    await db.close();
    throw error;
  }
  return {
    db,
    url:
      'postgresql://postgres:postgres@' +
      socket.getServerConn() +
      '/postgres?sslmode=disable',
    async close() {
      await socket.stop();
      await db.close();
    },
  };
}
