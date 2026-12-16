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
import { objectBody, period, scope, text } from '../common/input';
import { amountInput } from '../common/money';
import { BillingsService, type BillingUpdate } from './billings.service';

function changes(payload: Record<string, unknown>): BillingUpdate {
  const output: BillingUpdate = {};
  if (payload.value !== undefined) output.value = amountInput(payload.value);
  if (payload.description !== undefined) {
    output.description =
      payload.description === null || payload.description === ''
        ? null
        : text(payload.description, 'uma descrição', 1000);
  }
  if (payload.recurring !== undefined) {
    if (typeof payload.recurring !== 'boolean')
      throw new BadRequestException('Recorrência inválida.');
    output.recurring = payload.recurring;
  }
  return output;
}

@UseGuards(JwtAuthGuard)
@Controller('api/billings')
export class BillingsController {
  constructor(private readonly billingsService: BillingsService) {}

  @Get()
  listBillings(
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @CurrentUser() user: { id: string },
  ) {
    const parsed = period(year, month);
    return this.billingsService.listForMonth(
      user.id,
      parsed.year,
      parsed.month,
    );
  }

  @Post()
  createBilling(@Body() body: unknown, @CurrentUser() user: { id: string }) {
    const payload = objectBody(body);
    return this.billingsService.create(user.id, {
      ...changes(payload),
      ...period(payload.year, payload.month),
      categoryId: text(payload.categoryId, 'uma categoria'),
      value: amountInput(payload.value),
    });
  }

  @Patch(':id')
  updateBilling(
    @Param('id') id: string,
    @Body() body: unknown,
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @CurrentUser() user: { id: string },
  ) {
    const fields = changes(objectBody(body));
    if (!Object.keys(fields).length)
      throw new BadRequestException(
        'Informe os dados da entrada que deseja alterar.',
      );
    return this.billingsService.update(
      user.id,
      id,
      fields,
      period(year, month),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  deleteBilling(
    @Param('id') id: string,
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @Query('scope') requestedScope: unknown,
    @CurrentUser() user: { id: string },
  ) {
    return this.billingsService.remove(
      user.id,
      id,
      period(year, month),
      scope(requestedScope),
    );
  }
}
