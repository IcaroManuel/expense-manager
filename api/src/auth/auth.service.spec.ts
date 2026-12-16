import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AuthService, emailAddress } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AuthService', () => {
  it('normaliza um endereço válido e rejeita entrada inválida', () => {
    expect(emailAddress(' Teste@Example.test ')).toBe('teste@example.test');
    expect(() => emailAddress('inválido')).toThrow('Informe um e-mail válido.');
    expect(() => emailAddress(10)).toThrow('Informe um e-mail');
  });

  it('gera link com finalidade própria apenas para contas sem senha', async () => {
    const findUnique = jest
      .fn()
      .mockResolvedValue({ id: 'id', password: null });
    const jwt = new JwtService({ secret: 'unit-test-local' });
    const fixture = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwt },
        { provide: PrismaService, useValue: { user: { findUnique } } },
      ],
    }).compile();
    const service = fixture.get(AuthService);
    const link = await service.issueFirstAccess('pessoa@example.test');
    expect(jwt.verify(link)).toMatchObject({
      sub: 'id',
      purpose: 'dividao:first-access',
      aud: 'dividao:first-access',
    });
    findUnique.mockResolvedValueOnce({ id: 'id', password: 'hash' });
    await expect(
      service.issueFirstAccess('pessoa@example.test'),
    ).rejects.toThrow('Conta indisponível');
    await fixture.close();
  });
});
