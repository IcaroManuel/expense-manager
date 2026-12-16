import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EventHub } from '../common/patterns/event-hub';
import { RecurrenceSkipRepository } from '../common/repositories/recurrence-skip.repository';
import { ExpenseRepository } from './expense.repository';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';

@Module({
  imports: [AuthModule],
  controllers: [ExpensesController],
  providers: [
    ExpensesService,
    ExpenseRepository,
    RecurrenceSkipRepository,
    EventHub,
  ],
  exports: [ExpensesService],
})
export class ExpensesModule {}
