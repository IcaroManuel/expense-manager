import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownLeft, lucideArrowUpRight, lucideCalendarDays } from '@ng-icons/lucide';
import { catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { Finance, Summary } from '../../core/finance';
import { balanceChange, categoryBreakdown, hasMovements } from '../../core/financial-view';
import { Launches } from '../../core/launches';
import { MONTHS_PT } from '../../core/labels';
import { percent, sumCents } from '../../core/money';
import { currentPeriod, Period, shiftPeriod } from '../../core/period';
import { EmptyState, FinancialSummaryCard, LoadingSkeleton, Money, PageHeader, SegmentedControl } from '../../ui/design';
import { Select } from '../../ui/select';
import { AnnualChart } from './annual-chart';
import { SpendingChart } from '../dashboard/spending-chart';

type Scale = 'month' | 'quarter' | 'year';
const lengths = { month: 1, quarter: 3, year: 12 };
const loading = { loading: true, error: false, months: [] as Summary[] };

function earlier(period: Period, cutoff: Period) {
  return period.year < cutoff.year || (period.year === cutoff.year && period.month < cutoff.month);
}

@Component({
  selector: 'app-analytics',
  imports: [AnnualChart, EmptyState, FinancialSummaryCard, LoadingSkeleton, Money, NgIcon, PageHeader, SegmentedControl, Select, SpendingChart],
  providers: [provideIcons({ lucideArrowDownLeft, lucideArrowUpRight, lucideCalendarDays })],
  templateUrl: './analytics.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Analytics {
  private readonly finance = inject(Finance);
  protected readonly launches = inject(Launches);
  private readonly reference = currentPeriod();
  protected readonly year = signal(String(this.reference.year));
  protected readonly month = signal(this.reference.month);
  protected readonly scale = signal<Scale>('month');
  protected readonly scales = [
    { value: 'month', label: 'Mensal' }, { value: 'quarter', label: 'Trimestral' }, { value: 'year', label: 'Anual' },
  ] as const;
  protected readonly months = MONTHS_PT.map((label, index) => ({ value: String(index + 1), label }));
  protected readonly quarters = Array.from({ length: 4 }, (_, index) => ({ value: String(index * 3 + 1), label: (index + 1) + 'º trimestre' }));
  protected readonly years = Array.from({ length: 6 }, (_, index) => {
    const year = String(this.reference.year + 1 - index);
    return { value: year, label: year };
  });
  protected readonly percent = percent;
  protected readonly selection = computed(() => ({ year: Number(this.year()), revision: this.launches.changed() }));
  protected readonly state = toSignal(toObservable(this.selection).pipe(
    switchMap(({ year }) => forkJoin({
      current: this.finance.annual(year),
      previous: this.finance.annual(year - 1).pipe(catchError(() => of(null))),
    }).pipe(
      map(({ current, previous }) => ({ loading: false, error: false, months: [...(previous?.months ?? []), ...current.months] })),
      startWith(loading),
      catchError(() => of({ ...loading, loading: false, error: true })),
    )),
  ), { initialValue: loading });

  protected readonly quarterStart = computed(() => 1 + 3 * Math.floor((this.month() - 1) / 3));
  protected readonly view = computed(() => {
    const scale = this.scale();
    const length = lengths[scale];
    const month = scale === 'year' ? 1 : scale === 'quarter' ? this.quarterStart() : this.month();
    const start = { year: Number(this.year()), month };
    const end = shiftPeriod(start, length);
    const previous = shiftPeriod(start, -length);
    const chartStart = scale === 'month' ? shiftPeriod(start, -5) : start;
    const available = this.state().months.filter(hasMovements);
    const active = available.filter(row => !earlier(row, start) && earlier(row, end));
    const previousRows = available.filter(row => !earlier(row, previous) && earlier(row, start));
    const history = available.filter(row => !earlier(row, chartStart) && earlier(row, end));
    const balance = sumCents(active.map(row => row.balance));
    const income = sumCents(active.map(row => row.totalIncome));
    const expenses = sumCents(active.map(row => row.totalExpenses));
    const mostExpensive = scale === 'year' ? active.reduce<Summary | null>((worst, row) =>
      row.totalExpenses > (worst?.totalExpenses ?? 0n) ? row : worst, null) : null;
    return {
      active, history, income, expenses, balance, mostExpensive,
      comparison: active.length && previousRows.length ? balanceChange(balance, sumCents(previousRows.map(row => row.balance))) : null,
      outflow: categoryBreakdown(active, 'expensesByCategory'),
      inflow: categoryBreakdown(active, 'incomeByCategory', Infinity),
    };
  });

  protected selectMonth(value: string) { this.month.set(Number(value)); }
}
