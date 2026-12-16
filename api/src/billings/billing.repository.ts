import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Period } from '../common/input';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BillingRepository {
  constructor(private readonly prisma: PrismaService) {}

  listForMonth(
    userId: string,
    { year, month }: Period,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.billing.findMany({
      where: {
        userId,
        OR: [
          { recurring: false, year, month },
          {
            recurring: true,
            OR: [
              { startYear: { lt: year } },
              { startYear: year, startMonth: { lte: month } },
            ],
          },
        ],
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  listForYear(
    userId: string,
    year: number,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.billing.findMany({
      where: {
        userId,
        OR: [
          { recurring: false, year },
          { recurring: true, startYear: { lte: year } },
        ],
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  insert(
    data: Prisma.BillingUncheckedCreateInput,
    db: Prisma.TransactionClient,
  ) {
    return db.billing.create({ data });
  }

  findById(userId: string, id: string, db: Prisma.TransactionClient) {
    return db.billing.findFirst({ where: { userId, id } });
  }

  update(
    userId: string,
    id: string,
    data: Prisma.BillingUncheckedUpdateInput,
    db: Prisma.TransactionClient,
  ) {
    return db.billing.update({ where: { userId, id }, data });
  }

  async delete(userId: string, id: string, db: Prisma.TransactionClient) {
    await db.billing.deleteMany({ where: { userId, id } });
  }
}
