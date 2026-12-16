import { Injectable, NotFoundException } from '@nestjs/common';
import { Billing, Prisma } from '@prisma/client';
import { assertCategory } from '../common/category';
import { DeleteScope, Period, periodIndex } from '../common/input';
import { EventHub } from '../common/patterns/event-hub';
import { RecurrenceSkipRepository } from '../common/repositories/recurrence-skip.repository';
import { PrismaService } from '../prisma/prisma.service';
import { BillingRepository } from './billing.repository';

export interface BillingCreate extends Period {
  categoryId: string;
  value: string;
  description?: string | null;
  recurring?: boolean;
}

export interface BillingUpdate {
  value?: string;
  description?: string | null;
  recurring?: boolean;
}

@Injectable()
export class BillingsService {
  constructor(
    private readonly repo: BillingRepository,
    private readonly skips: RecurrenceSkipRepository,
    private readonly hub: EventHub,
    private readonly prisma: PrismaService,
  ) {}

  private materialize(doc: Billing, period: Period) {
    return {
      id: doc.id,
      categoryId: doc.categoryId,
      value: doc.value.toNumber(),
      description: doc.description,
      recurring: doc.recurring,
      ...period,
      created_at: doc.createdAt.toISOString(),
      updated_at: doc.updatedAt.toISOString(),
    };
  }

  private occursIn(doc: Billing, { year, month }: Period) {
    if (!doc.recurring) return doc.year === year && doc.month === month;
    return (
      doc.startYear !== null &&
      doc.startMonth !== null &&
      periodIndex(doc.startYear, doc.startMonth) <= periodIndex(year, month)
    );
  }

  private project(
    rows: Billing[],
    period: Period,
    skipped?: ReadonlySet<string>,
  ) {
    return rows
      .filter(
        (row) =>
          this.occursIn(row, period) &&
          (!row.recurring || !skipped?.has(row.id)),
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
      this.skips.listForMonth(userId, 'billing', period, db),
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
      this.skips.listForYear(userId, 'billing', year, db),
    ]);
    return Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      return this.project(rows, { year, month }, skipped.get(month));
    });
  }

  async create(
    userId: string,
    { year, month, recurring = false, ...fields }: BillingCreate,
  ) {
    const created = await this.prisma.atomic(async (db) => {
      await assertCategory(db, userId, fields.categoryId, 'INCOME');
      const now = new Date();
      return this.repo.insert(
        {
          ...fields,
          userId,
          recurring,
          startYear: recurring ? year : null,
          startMonth: recurring ? month : null,
          year: recurring ? null : year,
          month: recurring ? null : month,
          yearCreated: now.getFullYear(),
          monthCreated: now.getMonth() + 1,
        },
        db,
      );
    });
    this.hub.publish({ name: 'billing.created', payload: created });
    return this.materialize(created, { year, month });
  }

  async update(
    userId: string,
    id: string,
    { recurring, ...fields }: BillingUpdate,
    period: Period,
  ) {
    const updated = await this.prisma.atomic(async (db) => {
      const row = await this.repo.findById(userId, id, db);
      if (
        !row ||
        !this.occursIn(row, period) ||
        (row.recurring &&
          (await this.skips.listForMonth(userId, 'billing', period, db)).has(
            id,
          ))
      ) {
        throw new NotFoundException('Entrada não encontrada no período.');
      }
      if (recurring === undefined || recurring === row.recurring) {
        return this.repo.update(userId, id, fields, db);
      }

      if (!recurring)
        await this.skips.deleteAllForEntity(userId, 'billing', id, db);
      return this.repo.update(
        userId,
        id,
        {
          ...fields,
          recurring,
          startYear: recurring ? period.year : null,
          startMonth: recurring ? period.month : null,
          year: recurring ? null : period.year,
          month: recurring ? null : period.month,
        },
        db,
      );
    });
    this.hub.publish({ name: 'billing.updated', payload: updated });
    return this.materialize(updated, period);
  }

  async remove(userId: string, id: string, period: Period, scope: DeleteScope) {
    await this.prisma.atomic(async (db) => {
      const row = await this.repo.findById(userId, id, db);
      if (!row || !this.occursIn(row, period)) {
        throw new NotFoundException('Entrada não encontrada no período.');
      }
      if (row.recurring && scope === 'month') {
        await this.skips.addSkip(userId, 'billing', id, period, db);
      } else {
        await this.repo.delete(userId, id, db);
        await this.skips.deleteAllForEntity(userId, 'billing', id, db);
      }
    });
    this.hub.publish({
      name: scope === 'all' ? 'billing.template_deleted' : 'billing.deleted',
      payload: { id, ...period },
    });
  }
}
