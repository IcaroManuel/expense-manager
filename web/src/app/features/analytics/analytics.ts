import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAward, lucideLoaderCircle, lucideTrendingDown, lucideTrendingUp, lucideTriangleAlert } from '@ng-icons/lucide';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { AnnualSummary, Finance } from '../../core/finance';
import { INCOME_COLOR_PALETTE, MONTHS_PT } from '../../core/labels';
import { formatBRL, percent } from '../../core/money';
import { Notifications } from '../../core/notifications';
import { currentPeriod } from '../../core/period';
import { Select } from '../../ui/select';
import { AnnualChart } from './annual-chart';

const ACCENT_GREEN = 'bg-[#EDF2ED] text-[#4A6B4A] dark:bg-[#1a3a1e] dark:text-[#5a8c5e]';
const ACCENT_RED = 'bg-[#F9EBEA] text-[#B34A3E] dark:bg-[#3a1f1c] dark:text-[#ff8a80]';
const ACCENT_AMBER = 'bg-[#FDF6EA] text-[#C68B35] dark:bg-[#3a2f1a] dark:text-[#d9a043]';

@Component({
  selector: 'app-analytics',
  imports: [AnnualChart, NgIcon, Select],
  providers: [provideIcons({ lucideAward, lucideLoaderCircle, lucideTrendingDown, lucideTrendingUp, lucideTriangleAlert })],
  templateUrl: './analytics.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Analytics {
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  private readonly thisYear = currentPeriod().year;

  protected readonly year = signal(String(this.thisYear));
  protected readonly years = Array.from({ length: 5 }, (_, index) => {
    const year = String(this.thisYear - index);
    return { value: year, label: year };
  });
  protected readonly formatBRL = formatBRL;
  protected readonly percent = percent;
  protected readonly state = toSignal(toObservable(this.year).pipe(
    switchMap(year => this.finance.annual(Number(year)).pipe(
      map(data => ({ loading: false, data })),
      startWith({ loading: true, data: null }),
      catchError(() => {
        this.toast.error('Erro ao carregar dados do ano');
        return of({ loading: false, data: null });
      }),
    )),
  ), { initialValue: { loading: true, data: null } });
  protected readonly annual = computed(() => {
    const data = this.state().data;
    return data?.months.some(month => month.totalExpenses > 0n) ? data : null;
  });

  protected cards(data: AnnualSummary) {
    const { totals } = data;
    const positive = totals.balance >= 0n;
    return [
      { label: 'Total de entradas', value: formatBRL(totals.totalIncome), icon: 'lucideTrendingUp', accent: ACCENT_GREEN },
      { label: 'Total de saídas', value: formatBRL(totals.totalExpenses), icon: 'lucideTrendingDown', accent: ACCENT_RED },
      { label: 'Saldo do ano', value: formatBRL(totals.balance), icon: positive ? 'lucideAward' : 'lucideTriangleAlert', accent: positive ? ACCENT_GREEN : ACCENT_RED },
      { label: 'Mês mais caro', value: totals.worstMonth ? MONTHS_PT[totals.worstMonth - 1] : '—',
        sub: formatBRL(data.months.find(month => month.month === totals.worstMonth)?.totalExpenses),
        icon: 'lucideTriangleAlert', accent: ACCENT_AMBER },
    ];
  }

  protected groups(data: AnnualSummary) {
    return [
      { title: 'O que mais pesou no ano', buckets: data.expensesByCategory, total: data.totals.totalExpenses, income: false, empty: 'Nenhuma saída registrada em' },
      { title: 'De onde vieram as entradas', buckets: data.incomeByCategory, total: data.totals.totalIncome, income: true, empty: 'Nenhuma entrada registrada em' },
    ];
  }

  protected incomeColor(index: number) { return INCOME_COLOR_PALETTE[index % INCOME_COLOR_PALETTE.length]; }
}
