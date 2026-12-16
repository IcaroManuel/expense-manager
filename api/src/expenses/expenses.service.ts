import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Expense, ExpenseStatus, Prisma } from '@prisma/client';
import { assertCategory } from '../common/category';
import {
  atPeriodIndex,
  datePeriod,
  DeleteScope,
  Period,
} from '../common/input';
import { EventHub } from '../common/patterns/event-hub';
import { RecurrenceSkipRepository } from '../common/repositories/recurrence-skip.repository';
import { PrismaService } from '../prisma/prisma.service';
import { ExpenseRepository } from './expense.repository';
import {
  dueDateInPeriod,
  index,
  occursIn,
  periodsAfter,
  rowPeriod,
  samePeriod,
  seriesFields,
  singleFields,
  validateRange,
} from './expense-series';

const DUE_DATE_REQUIRED_FROM = new Date('2026-12-16T00:00:00-03:00');

function requiresDueDate(expense: Expense): boolean {
  // Records saved before the validation took effect may still have no date.
  return expense.date !== null && expense.createdAt >= DUE_DATE_REQUIRED_FROM;
}

export interface ExpenseUpdate {
  categoryId?: string;
  value?: string;
  status?: ExpenseStatus;
  color?: string;
  date?: Date | null;
  end?: Period | null;
}

export interface ExpenseCreate extends Omit<ExpenseUpdate, 'status'> {
  categoryId: string;
  value: string;
  date: Date;
}

@Injectable()
export class ExpensesService {
  constructor(
    private readonly repo: ExpenseRepository,
    private readonly skips: RecurrenceSkipRepository,
    private readonly hub: EventHub,
    private readonly prisma: PrismaService,
  ) {}

  private materialize(doc: Expense, period: Period) {
    return {
      id: doc.id,
      categoryId: doc.categoryId,
      value: doc.value.toNumber(),
      status: doc.status,
      color: doc.color,
      date: doc.date,
      dueDateRequired: requiresDueDate(doc),
      recurring: doc.recurring,
      recurrenceGroupId: doc.recurrenceGroupId,
      endYear: doc.endYear,
      endMonth: doc.endMonth,
      ...period,
      created_at: doc.createdAt.toISOString(),
      updated_at: doc.updatedAt.toISOString(),
    };
  }

  private project(
    rows: Expense[],
    period: Period,
    skipped?: ReadonlySet<string>,
  ) {
    return rows
      .filter(
        (row) =>
          occursIn(row, period) && (!row.recurring || !skipped?.has(row.id)),
      )
      .map((row) => this.materialize(row, period));
  }

  async listForMonth(
    userId: string,
    year: number,
    month: number,
    db?: Prisma.TransactionClient,
  ) {
    const period = { year, month };
    const [rows, skipped] = await Promise.all([
      this.repo.listForMonth(userId, period, db),
      this.skips.listForMonth(userId, 'expense', period, db),
    ]);
    return this.project(rows, period, skipped);
  }

  async listForYear(
    userId: string,
    year: number,
    db?: Prisma.TransactionClient,
  ) {
    const [rows, skipped] = await Promise.all([
      this.repo.listForYear(userId, year, db),
      this.skips.listForYear(userId, 'expense', year, db),
    ]);
    return Array.from({ length: 12 }, (_, offset) => {
      const month = offset + 1;
      return this.project(rows, { year, month }, skipped.get(month));
    });
  }

  async create(userId: string, { date, end, ...fields }: ExpenseCreate) {
    const start = datePeriod(date);
    if (end) validateRange(start, end);

    const created = await this.prisma.atomic(async (db) => {
      await assertCategory(db, userId, fields.categoryId, 'EXPENSE');
      const now = new Date();
      const base = {
        ...fields,
        date,
        userId,
        status: ExpenseStatus.PENDING,
        yearCreated: now.getFullYear(),
        monthCreated: now.getMonth() + 1,
      };
      if (!end)
        return this.repo.insert({ ...base, ...singleFields, ...start }, db);

      const series = seriesFields(crypto.randomUUID(), start, end);
      const first = await this.repo.insert(
        { ...base, ...series, ...start },
        db,
      );
      await this.repo.insertMany(
        periodsAfter(start, end).map((period) => ({
          ...base,
          ...series,
          ...period,
          date: dueDateInPeriod(date, period),
        })),
        db,
      );
      return first;
    });
    this.hub.publish({ name: 'expense.created', payload: created });
    return this.materialize(created, start);
  }

  async update(
    userId: string,
    id: string,
    { end, ...fields }: ExpenseUpdate,
    period: Period,
  ) {
    const updated = await this.prisma.atomic(async (db) => {
      const row = await this.findInPeriod(userId, id, period, db);
      if (
        row.recurring &&
        (await this.skips.listForMonth(userId, 'expense', period, db)).has(id)
      ) {
        throw new NotFoundException('Despesa não encontrada no período.');
      }
      if (
        row.status === 'PAID' &&
        !(
          fields.status === 'PENDING' &&
          Object.keys(fields).length === 1 &&
          end === undefined
        )
      ) {
        throw new BadRequestException(
          'Reabra a despesa antes de alterar seus dados.',
        );
      }
      if (fields.date === null && requiresDueDate(row)) {
        throw new BadRequestException('Informe a data de vencimento.');
      }
      const dateChanged =
        fields.date !== undefined &&
        fields.date?.getTime() !== row.date?.getTime();
      const target =
        dateChanged && fields.date ? datePeriod(fields.date) : period;
      if (dateChanged && row.recurring && !samePeriod(target, period)) {
        throw new BadRequestException(
          'Informe uma data dentro do mês da parcela.',
        );
      }

      const groupId = row.recurrenceGroupId ?? row.id;
      const start = row.recurring
        ? (rowPeriod(row.startYear, row.startMonth) ?? period)
        : target;
      const oldEnd = rowPeriod(row.endYear, row.endMonth);
      const changesEnd = end !== undefined && !samePeriod(end, oldEnd);
      if (
        fields.categoryId !== undefined ||
        (row.recurring && row.year === null) ||
        (changesEnd && end)
      ) {
        await assertCategory(
          db,
          userId,
          fields.categoryId ?? row.categoryId,
          'EXPENSE',
        );
      }
      const series = changesEnd
        ? await this.changeEnd(
            row,
            target,
            start,
            oldEnd,
            end,
            groupId,
            fields,
            db,
          )
        : row.recurring
          ? seriesFields(groupId, start, oldEnd)
          : singleFields;

      const data = { ...fields, ...series, ...target };
      if (row.recurring && row.year === null) {
        // A legacy template projects several months from one row. Editing one month creates an override.
        if (!row.recurrenceGroupId && series.recurring) {
          await this.repo.update(
            userId,
            id,
            { recurrenceGroupId: groupId },
            db,
          );
        }
        await this.skips.addSkip(userId, 'expense', id, period, db);
        return this.repo.insert(
          {
            categoryId: row.categoryId,
            status: row.status,
            value: row.value,
            color: row.color,
            date: row.date,
            yearCreated: row.yearCreated,
            monthCreated: row.monthCreated,
            ...data,
            userId,
          },
          db,
        );
      }
      return this.repo.update(userId, id, data, db);
    });
    this.hub.publish({ name: 'expense.updated', payload: updated });
    return this.materialize(
      updated,
      rowPeriod(updated.year, updated.month) ?? period,
    );
  }

  private async changeEnd(
    row: Expense,
    target: Period,
    start: Period,
    oldEnd: Period | null,
    end: Period | null,
    groupId: string,
    fields: Omit<ExpenseUpdate, 'end'>,
    db: Prisma.TransactionClient,
  ) {
    if (end) {
      validateRange(start, end);
      if (index(end) < index(target))
        throw new BadRequestException(
          'O término precisa incluir o mês da parcela em edição.',
        );
    }

    const members = row.recurrenceGroupId
      ? await this.repo.listGroup(row.userId, groupId, db)
      : [row];
    const legacy = members.find(
      (member) => member.recurring && member.year === null,
    );
    const limit = end ?? atPeriodIndex(index(target) - 1);
    const removed = members.filter((member) => {
      const period = rowPeriod(member.year, member.month);
      return (
        member.id !== row.id && period !== null && index(period) > index(limit)
      );
    });
    if (
      removed.some((member) => member.status === 'PAID') ||
      (legacy?.status === 'PAID' && (!oldEnd || index(limit) < index(oldEnd)))
    ) {
      throw new BadRequestException(
        'A alteração de término removeria parcelas pagas.',
      );
    }

    await this.repo.delete(
      row.userId,
      removed.map(({ id }) => id),
      db,
    );
    if (row.recurrenceGroupId)
      await this.repo.updateGroupEnd(row.userId, groupId, limit, db);
    if (legacy && !legacy.recurrenceGroupId) {
      await this.repo.update(
        row.userId,
        legacy.id,
        {
          recurrenceGroupId: groupId,
          endYear: limit.year,
          endMonth: limit.month,
        },
        db,
      );
    }
    if (!end) return singleFields;

    const series = seriesFields(groupId, start, end);
    if (!legacy) {
      // Extend only beyond the prior series endpoint. A month previously removed stays removed.
      const priorIndex = !row.recurring
        ? index(target)
        : members.reduce(
            (last, member) => {
              const period = rowPeriod(member.year, member.month);
              const endOfMember = rowPeriod(member.endYear, member.endMonth);
              return Math.max(
                last,
                period ? index(period) : last,
                endOfMember ? index(endOfMember) : last,
              );
            },
            oldEnd ? index(oldEnd) : index(target),
          );
      const newPeriods = periodsAfter(atPeriodIndex(priorIndex), end);
      if (!newPeriods.length) return series;

      const firstDueDate = members.find((member) =>
        samePeriod(rowPeriod(member.year, member.month), start),
      )?.date;
      const dueDate =
        fields.date && fields.date.getTime() !== row.date?.getTime()
          ? fields.date
          : (firstDueDate ?? row.date);
      if (!dueDate) {
        throw new BadRequestException(
          'Informe a data de vencimento para adicionar parcelas.',
        );
      }

      await this.repo.insertMany(
        newPeriods.map((period) => ({
          ...series,
          ...period,
          date: dueDateInPeriod(dueDate, period),
          userId: row.userId,
          categoryId: fields.categoryId ?? row.categoryId,
          value: fields.value ?? row.value,
          color: fields.color ?? row.color,
          status: 'PENDING',
          yearCreated: row.yearCreated,
          monthCreated: row.monthCreated,
        })),
        db,
      );
    }
    return series;
  }

  async remove(userId: string, id: string, period: Period, scope: DeleteScope) {
    await this.prisma.atomic(async (db) => {
      const row = await this.findInPeriod(userId, id, period, db);
      if (scope === 'all' && row.recurrenceGroupId) {
        await this.repo.deleteGroup(userId, row.recurrenceGroupId, db);
        await this.skips.deleteAllForEntity(
          userId,
          'expense',
          row.recurrenceGroupId,
          db,
        );
      } else if (scope === 'month' && row.recurring && row.year === null) {
        await this.skips.addSkip(userId, 'expense', id, period, db);
      } else {
        await this.repo.delete(userId, [id], db);
        if (scope === 'all')
          await this.skips.deleteAllForEntity(userId, 'expense', id, db);
      }
    });
    this.hub.publish({
      name: scope === 'all' ? 'expense.template_deleted' : 'expense.deleted',
      payload: { id, ...period },
    });
  }

  private async findInPeriod(
    userId: string,
    id: string,
    period: Period,
    db: Prisma.TransactionClient,
  ) {
    const row = await this.repo.findById(userId, id, db);
    if (!row || !occursIn(row, period))
      throw new NotFoundException('Despesa não encontrada no período.');
    return row;
  }
}
