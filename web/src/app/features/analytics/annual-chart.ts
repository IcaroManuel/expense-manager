import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import 'apexcharts/line';
import 'apexcharts/features/legend';
import 'apexcharts/features/keyboard';
import { ApexChart, ApexGrid, ApexXAxis, ChartCoreComponent } from 'ng-apexcharts';
import { Summary } from '../../core/finance';
import { MONTH_SHORT_PT } from '../../core/labels';
import { formatBRL } from '../../core/money';
import { Theme } from '../../core/theme';

@Component({
  selector: 'app-annual-chart',
  imports: [ChartCoreComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-[260px] sm:h-[300px]">
      <apx-chart-core [chart]="chart()" [series]="series()" [colors]="colors" [xaxis]="xaxis()" [grid]="grid()"
        [yaxis]="yaxis" [stroke]="stroke" [markers]="markers" [legend]="legend" [tooltip]="tooltip" />
    </div>
  `,
})
export class AnnualChart {
  readonly months = input.required<Summary[]>();

  private readonly theme = inject(Theme);
  private readonly wide = toSignal(
    inject(BreakpointObserver).observe('(min-width: 640px)').pipe(map(result => result.matches)),
    { requireSync: true },
  );
  protected readonly chart = computed<ApexChart>(() => ({
    type: 'line', height: this.wide() ? 300 : 260, background: 'transparent',
    parentHeightOffset: 0, animations: { speed: 400, animateGradually: { enabled: false } },
    foreColor: this.theme.dark() ? '#a0a0a0' : '#6B6A65',
    toolbar: { show: false }, zoom: { enabled: false },
  }));
  protected readonly colors = ['#B34A3E', '#4A6B4A'];
  protected readonly series = computed(() => [
    { name: 'Saídas', data: this.months().map(month => Number(month.totalExpenses)) },
    { name: 'Saldo', data: this.months().map(month => Number(month.balance)) },
  ]);
  protected readonly xaxis = computed<ApexXAxis>(() => ({
    categories: this.months().map(month => MONTH_SHORT_PT[month.month - 1]),
    axisBorder: { show: false }, axisTicks: { show: false }, tooltip: { enabled: false },
  }));
  protected readonly grid = computed<ApexGrid>(() => ({ borderColor: this.theme.dark() ? '#333' : '#EAE7E1', strokeDashArray: 3 }));
  protected readonly yaxis = { labels: { formatter: (value: number) => (value / 100000).toFixed(0) + 'k' } };
  protected readonly stroke = { curve: 'smooth' as const, width: 2.5 };
  protected readonly markers = { size: 4, strokeWidth: 0, hover: { size: 6 } };
  protected readonly legend = { fontSize: '12px', position: 'bottom' as const, inverseOrder: true, labels: { useSeriesColors: true } };
  protected readonly tooltip = { shared: true, intersect: false, y: { formatter: (cents: number) => formatBRL(BigInt(Math.round(cents))) } };
}
