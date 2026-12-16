import { addMonths, format, isValid, parseISO } from 'date-fns';

export interface Period { year: number; month: number }

export function currentPeriod(now = new Date()): Period {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function shiftPeriod(period: Period, offset: number): Period {
  return currentPeriod(addMonths(new Date(period.year, period.month - 1, 1), offset));
}

export function inputDate(iso: string | null | undefined): string {
  const value = parseISO(iso?.slice(0, 10) ?? '');
  return isValid(value) ? format(value, 'yyyy-MM-dd') : '';
}
