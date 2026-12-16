import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SummaryController } from './summary.controller';
import { SummaryService } from './summary.service';

it('rejeita mês fora do calendário e encaminha a referência anual válida', async () => {
  const forYear = jest.fn();
  const fixture = await Test.createTestingModule({
    controllers: [SummaryController],
    providers: [{ provide: SummaryService, useValue: { forYear } }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .compile();
  const controller = fixture.get(SummaryController);
  expect(() => controller.getSummary('2028', '13', { id: 'pessoa' })).toThrow();
  await controller.getAnnual('2028', { id: 'pessoa' });
  expect(forYear).toHaveBeenCalledWith('pessoa', 2028);
  await fixture.close();
});
