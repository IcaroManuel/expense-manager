import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  calendarDate,
  choice,
  objectBody,
  period,
  scope,
  text,
} from '../common/input';
import { amountInput } from '../common/money';
import { ExpensesService, type ExpenseUpdate } from './expenses.service';

const statuses = ['PENDING', 'PAID'] as const;

function endPeriod({ endYear, endMonth }: Record<string, unknown>) {
  if (endYear === undefined && endMonth === undefined) return undefined;
  if (endYear === null && endMonth === null) return null;
  return period(endYear, endMonth);
}

function changes(payload: Record<string, unknown>): ExpenseUpdate {
  const result: ExpenseUpdate = {};
  if (payload.categoryId !== undefined)
    result.categoryId = text(payload.categoryId, 'uma categoria');
  if (payload.value !== undefined) result.value = amountInput(payload.value);
  if (payload.status !== undefined)
    result.status = choice(payload.status, 'Status', statuses);
  if (payload.date !== undefined) result.date = calendarDate(payload.date);
  if (payload.color !== undefined) {
    if (
      typeof payload.color !== 'string' ||
      !/^#[\da-f]{6}$/i.test(payload.color)
    ) {
      throw new BadRequestException('Informe uma cor hexadecimal válida.');
    }
    result.color = payload.color;
  }
  const end = endPeriod(payload);
  if (end !== undefined) result.end = end;
  return result;
}

@UseGuards(JwtAuthGuard)
@Controller('api/expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  listExpenses(
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @CurrentUser() user: { id: string },
  ) {
    const parsed = period(year, month);
    return this.expensesService.listForMonth(
      user.id,
      parsed.year,
      parsed.month,
    );
  }

  @Post()
  createExpense(@Body() body: unknown, @CurrentUser() user: { id: string }) {
    const payload = objectBody(body);
    const fields = changes(payload);
    period(payload.year, payload.month);
    if (!fields.date)
      throw new BadRequestException('Informe a data de vencimento.');
    return this.expensesService.create(user.id, {
      date: fields.date,
      color: fields.color,
      end: fields.end,
      categoryId: text(payload.categoryId, 'uma categoria'),
      value: amountInput(payload.value),
    });
  }

  @Patch(':id')
  updateExpense(
    @Param('id') id: string,
    @Body() body: unknown,
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @CurrentUser() user: { id: string },
  ) {
    const fields = changes(objectBody(body));
    if (!Object.keys(fields).length)
      throw new BadRequestException(
        'Informe os dados da despesa que deseja alterar.',
      );
    return this.expensesService.update(
      user.id,
      id,
      fields,
      period(year, month),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  deleteExpense(
    @Param('id') id: string,
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @Query('scope') requestedScope: unknown,
    @CurrentUser() user: { id: string },
  ) {
    return this.expensesService.remove(
      user.id,
      id,
      period(year, month),
      scope(requestedScope),
    );
  }
}
