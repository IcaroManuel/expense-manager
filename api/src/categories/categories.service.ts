import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CategoryType, Prisma } from '@prisma/client';
import { prismaError } from '../common/category';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string, db: Prisma.TransactionClient = this.prisma) {
    return db.category.findMany({
      where: { userId },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
  }

  async create(
    userId: string,
    {
      name,
      type,
      icon = 'Tag',
      color,
    }: { name: string; type: CategoryType; icon?: string; color?: string },
  ) {
    try {
      return await this.prisma.category.create({
        data: { userId, name, type, icon, color },
      });
    } catch (error) {
      if (prismaError(error, 'P2002'))
        throw new BadRequestException('Categoria com este nome já existe.');
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    fields: { name?: string; type?: CategoryType; color?: string },
  ) {
    try {
      return await this.prisma.atomic(async (db) => {
        const category = await db.category.findFirst({ where: { id, userId } });
        if (!category) throw new NotFoundException('Categoria não encontrada.');
        if (
          fields.type &&
          fields.type !== category.type &&
          (await this.hasRecords(id, db))
        ) {
          throw new BadRequestException(
            'O tipo de uma categoria com lançamentos não pode ser alterado.',
          );
        }
        return db.category.update({ where: { id, userId }, data: fields });
      });
    } catch (error) {
      if (prismaError(error, 'P2002'))
        throw new BadRequestException(
          'Outra categoria com este nome já existe.',
        );
      throw error;
    }
  }

  async delete(userId: string, id: string) {
    try {
      return await this.prisma.category.delete({ where: { id, userId } });
    } catch (error) {
      if (prismaError(error, 'P2025'))
        throw new NotFoundException('Categoria não encontrada.');
      if (prismaError(error, 'P2003'))
        throw new BadRequestException(
          'Não é possível remover uma categoria que possui registros.',
        );
      throw error;
    }
  }

  private async hasRecords(categoryId: string, db: Prisma.TransactionClient) {
    const [expense, billing] = await Promise.all([
      db.expense.findFirst({ where: { categoryId }, select: { id: true } }),
      db.billing.findFirst({ where: { categoryId }, select: { id: true } }),
    ]);
    return Boolean(expense || billing);
  }
}
