import { add, dinero, toDecimal, toSnapshot } from 'dinero.js/bigint';
import { BRL } from 'dinero.js/bigint/currencies';

const amount = (cents: bigint) => dinero({ amount: cents, currency: BRL });
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function centsFromDecimal(value: string | number | null | undefined): bigint {
  const parts = /^(-?)(\d*)(?:\.(\d+))?$/.exec(String(value ?? '').trim());
  if (!parts || !(parts[2] || parts[3])) return 0n;

  const [, sign, whole, fraction = ''] = parts;
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2)) + ((fraction[2] ?? '0') >= '5' ? 1n : 0n);
  return sign ? -cents : cents;
}

export function centsFromInput(value: string | number): bigint {
  const text = String(value);
  return centsFromDecimal(text.includes(',') ? text.replaceAll('.', '').replace(',', '.') : text);
}

export function sumCents(values: readonly bigint[]): bigint {
  return toSnapshot(values.reduce((total, value) => add(total, amount(value)), amount(0n))).amount;
}

export function decimalFromCents(cents: bigint): string {
  return toDecimal(amount(cents));
}

export function formatBRL(cents: bigint | null | undefined): string {
  const [whole, fraction] = decimalFromCents(cents ?? 0n).split('.');
  const integer = whole === '-0' ? -0 : BigInt(whole);
  return currency.formatToParts(integer).map(part => part.type === 'fraction' ? fraction : part.value).join('');
}

export function percent(part: bigint, total: bigint): number {
  return total === 0n ? 0 : Number(part * 100_000_000n / total) / 1_000_000;
}

// The existing HTTP contract represents amounts as JSON numbers in reais.
export function wireValue(cents: bigint): number {
  return Number(decimalFromCents(cents));
}
