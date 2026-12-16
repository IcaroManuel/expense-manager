import { Module } from '@nestjs/common';
import { SummaryController } from './summary.controller';
import { SummaryService } from './summary.service';
import { ExpensesModule } from '../expenses/expenses.module';
import { BillingsModule } from '../billings/billings.module';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [AuthModule, BillingsModule, ExpensesModule, CategoriesModule],
  controllers: [SummaryController],
  providers: [SummaryService],
})
export class SummaryModule {}
