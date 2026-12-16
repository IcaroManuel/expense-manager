import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Period } from '../input';
import { PrismaService } from '../../prisma/prisma.service';

type Kind = 'billing' | 'expense';

@Injectable()
export class RecurrenceSkipRepository {
  constructor(private readonly prisma: PrismaService) {}

  async addSkip(
    userId: string,
    entityKind: Kind,
    entityId: string,
    period: Period,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const key = { userId, entityKind, entityId, ...period };
    await db.recurrenceSkip.upsert({
      where: { userId_entityKind_entityId_year_month: key },
      update: {},
      create: key,
    });
  }

  async listForMonth(
    userId: string,
    entityKind: Kind,
    period: Period,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const rows = await db.recurrenceSkip.findMany({
      where: { userId, entityKind, ...period },
      select: { entityId: true },
    });
    return new Set(rows.map((row) => row.entityId));
  }

  async listForYear(
    userId: string,
    entityKind: Kind,
    year: number,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const skips = await db.recurrenceSkip.findMany({
      where: { userId, entityKind, year },
      select: { month: true, entityId: true },
    });
    const months = new Map<number, Set<string>>();
    for (const { month, entityId } of skips) {
      const ids = months.get(month) ?? new Set<string>();
      ids.add(entityId);
      months.set(month, ids);
    }
    return months;
  }

  async deleteAllForEntity(
    userId: string,
    entityKind: Kind,
    entityId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    await db.recurrenceSkip.deleteMany({
      where: { userId, entityKind, entityId },
    });
  }
}
