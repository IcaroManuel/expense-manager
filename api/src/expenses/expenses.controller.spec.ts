import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';

it('rejeita uma data inexistente e um término incompleto', async () => {
  const create = jest.fn();
  const fixture = await Test.createTestingModule({
    controllers: [ExpensesController],
    providers: [{ provide: ExpensesService, useValue: { create } }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .compile();
  const handler = fixture.get(ExpensesController);
  const base = {
    year: 2028,
    month: 2,
    categoryId: 'a',
    value: 1.01,
    status: 'PENDING',
  };
  expect(() =>
    handler.createExpense({ ...base, date: '2028-02-31' }, { id: 'pessoa' }),
  ).toThrow();
  expect(() =>
    handler.createExpense(
      { ...base, date: '2028-02-29', endYear: 2029 },
      { id: 'pessoa' },
    ),
  ).toThrow();
  expect(() => handler.createExpense(base, { id: 'pessoa' })).toThrow(
    'Informe a data de vencimento.',
  );
  expect(create).not.toHaveBeenCalled();
  await fixture.close();
});
