import { isolatedDb } from './isolated-db';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

jest.setTimeout(45_000);

it('preenche a cor das categorias existentes e preserva as cores legadas das despesas', async () => {
  const database = await isolatedDb(async (name, db) => {
    if (name !== '20261216193000_add_category_color') return;
    await db.exec(`
      INSERT INTO users (id, email, name, "updatedAt")
      VALUES ('legacy', 'legacy@example.test', 'Legado', now());
      INSERT INTO categories (id, name, type, icon, "userId", "updatedAt") VALUES
        ('food', 'Alimentação', 'EXPENSE', 'Apple', 'legacy', now()),
        ('income', 'Salário', 'INCOME', 'DollarSign', 'legacy', now()),
        ('unknown', 'Outros', 'EXPENSE', 'OutroÍcone', 'legacy', now());
      INSERT INTO expenses (id, status, value, color, "userId", "categoryId", "updatedAt")
      VALUES ('old-expense', 'PAID', 123.45, '#820AD1', 'legacy', 'food', now());
    `);
  });
  try {
    const categories = await database.db.query(
      'SELECT id, color FROM categories ORDER BY id',
    );
    expect(categories.rows).toEqual([
      { id: 'food', color: '#8B5CF6' },
      { id: 'income', color: '#14B8A6' },
      { id: 'unknown', color: '#3B82F6' },
    ]);
    const expenses = await database.db.query(
      'SELECT value, color, status FROM expenses',
    );
    expect(expenses.rows).toEqual([
      { value: '123.45', color: '#820AD1', status: 'PAID' },
    ]);
  } finally {
    await database.close();
  }
});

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
