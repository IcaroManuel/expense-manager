import { Prisma } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { EventHub } from '../common/patterns/event-hub';
import { RecurrenceSkipRepository } from '../common/repositories/recurrence-skip.repository';
import { PrismaService } from '../prisma/prisma.service';
import { BillingRepository } from './billing.repository';
import { BillingsService } from './billings.service';

it('projeta a entrada anual a partir do início e respeita a exceção mensal', async () => {
  const row = {
    id: 'renda',
    categoryId: 'salario',
    value: new Prisma.Decimal('0.01'),
    recurring: true,
    startYear: 2028,
    startMonth: 9,
    createdAt: new Date('2028-09-01'),
    updatedAt: new Date('2028-09-01'),
  };
  const fixture = await Test.createTestingModule({
    providers: [
      BillingsService,
      {
        provide: BillingRepository,
        useValue: { listForYear: jest.fn().mockResolvedValue([row]) },
      },
      {
        provide: RecurrenceSkipRepository,
        useValue: {
          listForYear: jest
            .fn()
            .mockResolvedValue(new Map([[10, new Set(['renda'])]])),
        },
      },
      { provide: EventHub, useValue: {} },
      { provide: PrismaService, useValue: {} },
    ],
  }).compile();
  const months = await fixture.get(BillingsService).listForYear('pessoa', 2028);
  expect(months[7]).toEqual([]);
  expect(months[8]).toMatchObject([{ value: 0.01, month: 9 }]);
  expect(months[9]).toEqual([]);
  expect(months[10]).toMatchObject([{ value: 0.01, month: 11 }]);
  await fixture.close();
});
