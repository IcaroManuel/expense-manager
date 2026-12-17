import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Period } from '../common/input';
import { PrismaService } from '../prisma/prisma.service';

const categoryColor = {
  category: { select: { color: true } },
} satisfies Prisma.ExpenseInclude;
export type ExpenseWithCategoryColor = Prisma.ExpenseGetPayload<{
  include: typeof categoryColor;
}>;

@Injectable()
export class ExpenseRepository {
  constructor(private readonly prisma: PrismaService) {}

  listForMonth(
    userId: string,
    { year, month }: Period,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.expense.findMany({
      include: categoryColor,
      where: {
        userId,
        OR: [
          { year, month },
          {
            recurring: true,
            year: null,
            AND: [
              {
                OR: [
                  { startYear: { lt: year } },
                  { startYear: year, startMonth: { lte: month } },
                ],
              },
              {
                OR: [
                  { endYear: null },
                  { endYear: { gt: year } },
                  { endYear: year, endMonth: { gte: month } },
                ],
              },
            ],
          },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  listForYear(
    userId: string,
    year: number,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.expense.findMany({
      include: categoryColor,
      where: {
        userId,
        OR: [
          { year },
          {
            recurring: true,
            year: null,
            startYear: { lte: year },
            OR: [{ endYear: null }, { endYear: { gte: year } }],
          },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  insert(
    data: Prisma.ExpenseUncheckedCreateInput,
    db: Prisma.TransactionClient,
  ) {
    return db.expense.create({ data, include: categoryColor });
  }

  async insertMany(
    data: Prisma.ExpenseCreateManyInput[],
    db: Prisma.TransactionClient,
  ) {
    if (data.length) await db.expense.createMany({ data });
  }

  findById(userId: string, id: string, db: Prisma.TransactionClient) {
    return db.expense.findFirst({ where: { userId, id } });
  }

  listGroup(
    userId: string,
    recurrenceGroupId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.expense.findMany({ where: { userId, recurrenceGroupId } });
  }

  update(
    userId: string,
    id: string,
    data: Prisma.ExpenseUncheckedUpdateInput,
    db: Prisma.TransactionClient,
  ) {
    return db.expense.update({
      where: { userId, id },
      data,
      include: categoryColor,
    });
  }

  async updateGroupEnd(
    userId: string,
    groupId: string,
    { year, month }: Period,
    db: Prisma.TransactionClient,
  ) {
    await db.expense.updateMany({
      where: { userId, recurrenceGroupId: groupId },
      data: { endYear: year, endMonth: month },
    });
  }

  async delete(userId: string, ids: string[], db: Prisma.TransactionClient) {
    if (ids.length)
      await db.expense.deleteMany({ where: { userId, id: { in: ids } } });
  }

  async deleteGroup(
    userId: string,
    recurrenceGroupId: string,
    db: Prisma.TransactionClient,
  ) {
    await db.expense.deleteMany({ where: { userId, recurrenceGroupId } });
  }
}
