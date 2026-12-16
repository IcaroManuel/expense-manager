import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export function amountInput(value: unknown): string {
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new BadRequestException('Informe um valor monetário.');
  }
  const decimal = String(value);
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(decimal) || cents(decimal) === 0n) {
    throw new BadRequestException(
      'Informe um valor entre R$ 0,01 e R$ 99.999.999,99 com até duas casas decimais.',
    );
  }
  return decimal;
}

export function cents(value: Prisma.Decimal | number | string): bigint {
  return BigInt(new Prisma.Decimal(value).times(100).toFixed(0));
}

export function reais(value: bigint): number {
  return Number(value) / 100;
}
