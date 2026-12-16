import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BillingsController } from './billings.controller';
import { BillingsService } from './billings.service';

it('valida período e centavos antes de criar a entrada', async () => {
  const create = jest.fn();
  const fixture = await Test.createTestingModule({
    controllers: [BillingsController],
    providers: [{ provide: BillingsService, useValue: { create } }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .compile();
  const controller = fixture.get(BillingsController);
  expect(() =>
    controller.createBilling(
      { year: 2028, month: 13, categoryId: 'a', value: 0.01 },
      { id: 'pessoa' },
    ),
  ).toThrow();
  expect(() =>
    controller.createBilling(
      { year: 2028, month: 1, categoryId: 'a', value: 10.005 },
      { id: 'pessoa' },
    ),
  ).toThrow();
  await controller.createBilling(
    { year: 2028, month: 1, categoryId: 'a', value: 0.01 },
    { id: 'pessoa' },
  );
  expect(create).toHaveBeenCalledWith('pessoa', {
    year: 2028,
    month: 1,
    categoryId: 'a',
    value: '0.01',
  });
  await fixture.close();
});
