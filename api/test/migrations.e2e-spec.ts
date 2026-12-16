import { isolatedDb } from './isolated-db';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

jest.setTimeout(45_000);

it('preserva o início original de uma recorrência ao migrar um banco legado', async () => {
  const database = await isolatedDb(async (name, db) => {
    if (name !== '20260709225959_backup_billing_recurrence_start') return;
    await db.exec(`
      INSERT INTO users (id, email, name, "updatedAt") VALUES ('legacy', 'legacy@example.test', 'Legado', now());
      INSERT INTO billings (id, name, type, value, recurring, "startYear", "startMonth", "createdAt", "updatedAt", "userId")
      VALUES ('entry', 'Receita', 'SALARY', 34.56, true, 2023, 1, '2024-06-01', now(), 'legacy');
    `);
  });
  try {
    const result = await database.db.query(`
      SELECT b.value, b."startYear", b."startMonth", c.type
      FROM billings b JOIN categories c ON b."categoryId" = c.id
      WHERE b.id = 'entry'
    `);
    expect(result.rows).toEqual([
      { value: '34.56', startYear: 2023, startMonth: 1, type: 'INCOME' },
    ]);
    expect(
      (
        await database.db.query(
          `SELECT to_regclass('"_billing_recurrence_start_backup"') AS remaining`,
        )
      ).rows,
    ).toEqual([{ remaining: null }]);
    // A database that has already dropped the original columns has nothing to restore.
    for (const name of [
      '20260709225959_backup_billing_recurrence_start',
      '20261216190000_restore_billing_recurrence_start',
    ]) {
      await database.db.exec(
        await readFile(
          join(__dirname, '../prisma/migrations', name, 'migration.sql'),
          'utf8',
        ),
      );
    }
    expect(
      (
        await database.db.query(
          'SELECT "startYear", "startMonth" FROM billings WHERE id = $1',
          ['entry'],
        )
      ).rows,
    ).toEqual([{ startYear: 2023, startMonth: 1 }]);
  } finally {
    await database.close();
  }
});
