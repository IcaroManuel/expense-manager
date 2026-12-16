import { BadRequestException } from '@nestjs/common';
import { CategoryType, Prisma } from '@prisma/client';

export async function assertCategory(
  db: Prisma.TransactionClient,
  userId: string,
  id: string,
  type: CategoryType,
): Promise<void> {
  const category = await db.category.findFirst({
    where: { id, userId, type },
    select: { id: true },
  });
  if (!category)
    throw new BadRequestException(
      'Selecione uma categoria válida para o lançamento.',
    );
}

export function prismaError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
