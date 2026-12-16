import { BadRequestException } from '@nestjs/common';
import { Expense } from '@prisma/client';
import { atPeriodIndex, Period, periodIndex } from '../common/input';

export function rowPeriod(
  year: number | null,
  month: number | null,
): Period | null {
  return year !== null && month !== null ? { year, month } : null;
}

export function index({ year, month }: Period) {
  return periodIndex(year, month);
}

export function samePeriod(left: Period | null, right: Period | null) {
  return left?.year === right?.year && left?.month === right?.month;
}

export function occursIn(row: Expense, period: Period) {
  if (row.year !== null)
    return row.year === period.year && row.month === period.month;
  const start = rowPeriod(row.startYear, row.startMonth);
  const end = rowPeriod(row.endYear, row.endMonth);
  return (
    row.recurring &&
    start !== null &&
    index(start) <= index(period) &&
    (!end || index(end) >= index(period))
  );
}

export function validateRange(start: Period, end: Period) {
  const difference = index(end) - index(start);
  if (difference < 0)
    throw new BadRequestException(
      'A data de término não pode ser anterior ao mês inicial.',
    );
  if (difference >= 360)
    throw new BadRequestException('O período de recorrência é muito longo.');
}

export function periodsAfter(start: Period, end: Period): Period[] {
  return Array.from(
    { length: Math.max(0, index(end) - index(start)) },
    (_, offset) => atPeriodIndex(index(start) + offset + 1),
  );
}

export function dueDateInPeriod(date: Date, { year, month }: Period): Date {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dueDate = new Date(date);
  dueDate.setUTCFullYear(year, month - 1, Math.min(date.getUTCDate(), lastDay));
  return dueDate;
}

export function seriesFields(
  groupId: string,
  start: Period,
  end: Period | null,
) {
  return {
    recurring: true,
    recurrenceGroupId: groupId,
    startYear: start.year,
    startMonth: start.month,
    endYear: end?.year ?? null,
    endMonth: end?.month ?? null,
  };
}

export const singleFields = {
  recurring: false,
  recurrenceGroupId: null,
  startYear: null,
  startMonth: null,
  endYear: null,
  endMonth: null,
};
