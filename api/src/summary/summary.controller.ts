import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { period, yearNumber } from '../common/input';
import { SummaryService } from './summary.service';

@UseGuards(JwtAuthGuard)
@Controller('api/summary')
export class SummaryController {
  constructor(private readonly summaryService: SummaryService) {}

  @Get()
  getSummary(
    @Query('year') year: unknown,
    @Query('month') month: unknown,
    @CurrentUser() user: { id: string },
  ) {
    const selected = period(year, month);
    return this.summaryService.forMonth(user.id, selected.year, selected.month);
  }

  @Get('annual')
  getAnnual(@Query('year') year: unknown, @CurrentUser() user: { id: string }) {
    return this.summaryService.forYear(user.id, yearNumber(year));
  }
}
