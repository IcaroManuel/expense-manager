import { Prisma } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { EventHub } from '../common/patterns/event-hub';
import { RecurrenceSkipRepository } from '../common/repositories/recurrence-skip.repository';
import { PrismaService } from '../prisma/prisma.service';
import { ExpenseRepository } from './expense.repository';
import { ExpensesService } from './expenses.service';

it('projeta despesas antigas e avulsas nas mesmas faturas mensais do ano', async () => {
  const base = {
    categoryId: 'moradia',
    category: { color: '#8B5CF6' },
    color: '#820AD1',
    value: new Prisma.Decimal('1.01'),
    status: 'PENDING',
    createdAt: new Date('2028-04-01'),
    updatedAt: new Date('2028-04-01'),
  };
  const fixture = await Test.createTestingModule({
    providers: [
      ExpensesService,
      {
        provide: ExpenseRepository,
        useValue: {
          listForYear: jest.fn().mockResolvedValue([
            {
              ...base,
              id: 'legada',
              year: null,
              recurring: true,
              startYear: 2028,
              startMonth: 4,
              endYear: 2028,
              endMonth: 5,
            },
            { ...base, id: 'avulsa', year: 2028, month: 5, recurring: false },
          ]),
        },
      },
      {
        provide: RecurrenceSkipRepository,
        useValue: { listForYear: jest.fn().mockResolvedValue(new Map()) },
      },
      { provide: EventHub, useValue: {} },
      { provide: PrismaService, useValue: {} },
    ],
  }).compile();
  const months = await fixture.get(ExpensesService).listForYear('pessoa', 2028);
  expect(months[2]).toEqual([]);
  expect(months[3]).toMatchObject([{ id: 'legada', color: '#8B5CF6' }]);
  expect(months[4]).toMatchObject([
    { id: 'legada', color: '#8B5CF6' },
    { id: 'avulsa', color: '#8B5CF6' },
  ]);
  expect(months[5]).toEqual([]);
  await fixture.close();
});
