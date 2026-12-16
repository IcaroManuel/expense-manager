import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EventHub } from '../common/patterns/event-hub';
import { RecurrenceSkipRepository } from '../common/repositories/recurrence-skip.repository';
import { BillingRepository } from './billing.repository';
import { BillingsController } from './billings.controller';
import { BillingsService } from './billings.service';

@Module({
  imports: [AuthModule],
  controllers: [BillingsController],
  providers: [
    BillingsService,
    BillingRepository,
    RecurrenceSkipRepository,
    EventHub,
  ],
  exports: [BillingsService],
})
export class BillingsModule {}
