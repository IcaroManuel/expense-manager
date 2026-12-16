import { Test } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

it('cria o controller com a dependência de autenticação declarada', async () => {
  const fixture = await Test.createTestingModule({
    controllers: [AuthController],
    providers: [{ provide: AuthService, useValue: {} }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .compile();
  expect(fixture.get(AuthController)).toBeDefined();
  await fixture.close();
});
