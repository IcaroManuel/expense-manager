import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { prismaError } from '../common/category';
import { text } from '../common/input';
import { PrismaService } from '../prisma/prisma.service';

const SALT_ROUNDS = 12;
const FIRST_ACCESS = 'dividao:first-access';

export function emailAddress(value: unknown): string {
  const email = text(value, 'um e-mail', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    throw new BadRequestException('Informe um e-mail válido.');
  }
  return email;
}

function newPassword(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length < 8 ||
    Buffer.byteLength(value, 'utf8') > 72
  ) {
    throw new BadRequestException(
      'Informe uma senha com pelo menos 8 caracteres e até 72 bytes.',
    );
  }
  return value;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  signToken(user: { id: string; email: string; name: string }): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      name: user.name,
      purpose: 'session',
    });
  }

  async login(emailInput: unknown, password: unknown) {
    const email = emailAddress(emailInput);
    if (typeof password !== 'string' || !password)
      throw new BadRequestException('Informe a senha.');

    const user = await this.prisma.user.findUnique({ where: { email } });
    const genericError = new UnauthorizedException(
      'E-mail ou senha inválidos.',
    );
    if (!user) throw genericError;
    if (!user.password)
      throw new UnauthorizedException(
        'Solicite um link de primeiro acesso para definir sua senha.',
      );
    if (!(await bcrypt.compare(password, user.password))) throw genericError;
    return user;
  }

  async registerUser(
    emailInput: unknown,
    nameInput: unknown,
    passwordInput: unknown,
  ) {
    const email = emailAddress(emailInput);
    const name = text(nameInput, 'um nome');
    const password = newPassword(passwordInput);
    if (
      await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      })
    ) {
      throw new ConflictException('E-mail já cadastrado. Faça o login.');
    }

    try {
      return await this.prisma.user.create({
        data: {
          email,
          name,
          password: await bcrypt.hash(password, SALT_ROUNDS),
        },
      });
    } catch (error) {
      if (prismaError(error, 'P2002'))
        throw new ConflictException('E-mail já cadastrado. Faça o login.');
      throw error;
    }
  }

  async issueFirstAccess(emailInput: unknown): Promise<string> {
    const email = emailAddress(emailInput);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, password: true },
    });
    if (!user || user.password !== null)
      throw new BadRequestException('Conta indisponível para primeiro acesso.');
    return this.jwtService.sign(
      { sub: user.id, purpose: FIRST_ACCESS },
      { audience: FIRST_ACCESS, expiresIn: '20m' },
    );
  }

  async setInitialPassword(tokenInput: unknown, passwordInput: unknown) {
    const password = newPassword(passwordInput);
    const token = text(tokenInput, 'um link válido de primeiro acesso', 2048);
    const id = this.firstAccessUserId(token);
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.password !== null)
      throw new UnauthorizedException('Link expirado ou já utilizado.');

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const updated = await this.prisma.user.updateMany({
      where: { id, password: null },
      data: { password: hash },
    });
    if (updated.count !== 1)
      throw new UnauthorizedException('Link expirado ou já utilizado.');
    return user;
  }

  async findUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new UnauthorizedException('Sessão inválida.');
    return user;
  }

  private firstAccessUserId(token: string) {
    try {
      const claims = this.jwtService.verify<{ sub?: string; purpose?: string }>(
        token,
        {
          audience: FIRST_ACCESS,
          algorithms: ['HS256'],
        },
      );
      if (
        claims.purpose === FIRST_ACCESS &&
        typeof claims.sub === 'string' &&
        claims.sub
      )
        return claims.sub;
    } catch {
      throw new UnauthorizedException('Link expirado ou inválido.');
    }
    throw new UnauthorizedException('Link expirado ou inválido.');
  }
}
