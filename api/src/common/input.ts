import { BadRequestException } from '@nestjs/common';

export interface Period {
  year: number;
  month: number;
}

export type DeleteScope = 'month' | 'all';

export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('Informe um corpo JSON válido.');
  }
  return value as Record<string, unknown>;
}

export function text(value: unknown, field: string, max = 255): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new BadRequestException(
      `Informe ${field} com até ${max} caracteres.`,
    );
  }
  return value.trim();
}

export function choice<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T {
  const found = allowed.find((option) => option === value);
  if (found === undefined) throw new BadRequestException(`${field} inválido.`);
  return found;
}

export function yearNumber(value: unknown): number {
  const year = integer(value);
  if (year < 1900 || year > 9999)
    throw new BadRequestException('Informe um ano entre 1900 e 9999.');
  return year;
}

export function monthNumber(value: unknown): number {
  const month = integer(value);
  if (month < 1 || month > 12)
    throw new BadRequestException('Informe um mês entre 1 e 12.');
  return month;
}

export function period(year: unknown, month: unknown): Period {
  return { year: yearNumber(year), month: monthNumber(month) };
}

export function periodIndex(year: number, month: number) {
  return year * 12 + month - 1;
}

export function atPeriodIndex(index: number): Period {
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function scope(value: unknown): DeleteScope {
  return value === undefined
    ? 'month'
    : choice(value, 'Escopo', ['month', 'all']);
}

export function calendarDate(value: unknown): Date | null {
  if (value === null || value === '') return null;
  const error = () =>
    new BadRequestException('Informe uma data de vencimento válida.');
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(
      value,
    )
  ) {
    throw error();
  }

  const day = value.slice(0, 10);
  const midnight = new Date(day + 'T00:00:00Z');
  const date = new Date(value);
  if (
    !Number.isFinite(date.getTime()) ||
    !Number.isFinite(midnight.getTime()) ||
    midnight.toISOString().slice(0, 10) !== day ||
    date.getUTCFullYear() < 1900 ||
    date.getUTCFullYear() > 9999
  ) {
    throw error();
  }
  return date;
}

export function datePeriod(date: Date): Period {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

function integer(value: unknown): number {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new BadRequestException('Informe mês e ano como números inteiros.');
  }
  return value;
}
