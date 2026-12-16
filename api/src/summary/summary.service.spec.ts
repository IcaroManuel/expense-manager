import { Prisma } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { BillingsService } from '../billings/billings.service';
import { CategoriesService } from '../categories/categories.service';
import { ExpensesService } from '../expenses/expenses.service';
import { PrismaService } from '../prisma/prisma.service';
import { SummaryService } from './summary.service';

it('consolida os 12 meses usando consultas por ano e soma exata de centavos', async () => {
  const listBillings = jest
    .fn()
    .mockResolvedValue([
      [{ value: 0.1, categoryId: 'renda' }],
      [{ value: 0.2, categoryId: 'renda' }],
      ...Array.from({ length: 10 }, () => []),
    ]);
  const listExpenses = jest
    .fn()
    .mockResolvedValue(Array.from({ length: 12 }, () => []));
  const db = {} as Prisma.TransactionClient;
  const fixture = await Test.createTestingModule({
    providers: [
      SummaryService,
      { provide: BillingsService, useValue: { listForYear: listBillings } },
      { provide: ExpensesService, useValue: { listForYear: listExpenses } },
      {
        provide: CategoriesService,
        useValue: { list: jest.fn().mockResolvedValue([]) },
      },
      {
        provide: PrismaService,
        useValue: {
          $transaction: (fn: (client: Prisma.TransactionClient) => unknown) =>
            fn(db),
        },
      },
    ],
  }).compile();
  const summary = await fixture.get(SummaryService).forYear('pessoa', 2028);
  expect(summary.months).toHaveLength(12);
  expect(summary.totals).toMatchObject({
    totalIncome: 0.3,
    balance: 0.3,
    totalExpenses: 0,
  });
  expect(listBillings).toHaveBeenCalledTimes(1);
  expect(listExpenses).toHaveBeenCalledTimes(1);
  await fixture.close();
});
