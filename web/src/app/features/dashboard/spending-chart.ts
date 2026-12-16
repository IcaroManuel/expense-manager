import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import 'apexcharts/donut';
import 'apexcharts/features/keyboard';
import { ApexChart, ChartCoreComponent } from 'ng-apexcharts';
import { Summary } from '../../core/finance';
import { EXPENSE_COLOR_PALETTE } from '../../core/labels';
import { formatBRL, percent, sumCents } from '../../core/money';
import { Theme } from '../../core/theme';

@Component({
  selector: 'app-spending-chart',
  imports: [ChartCoreComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './spending-chart.html',
})
export class SpendingChart {
  readonly summary = input<Summary | null>(null);
  private readonly theme = inject(Theme);
  private readonly wide = toSignal(
    inject(BreakpointObserver).observe('(min-width: 640px)').pipe(map(result => result.matches)),
    { requireSync: true },
  );

  protected readonly buckets = computed(() => this.summary()?.expensesByCategory.filter(item => item.value > 0n).map(item => ({
    ...item, color: item.color || EXPENSE_COLOR_PALETTE[0].value,
    percent: (this.summary()?.totalIncome ?? 0n) > 0n ? percent(item.value, this.summary()!.totalIncome) : 0,
  })) ?? []);
  protected readonly chart = computed<ApexChart>(() => ({
    type: 'donut', height: this.wide() ? 220 : 200, background: 'transparent',
    parentHeightOffset: 0, sparkline: { enabled: true }, animations: { speed: 350 },
    foreColor: this.theme.dark() ? '#a0a0a0' : '#6B6A65', toolbar: { show: false },
  }));
  protected readonly series = computed(() => this.buckets().map(item => Number(item.value)));
  protected readonly labels = computed(() => this.buckets().map(item => item.categoryName));
  protected readonly colors = computed(() => this.buckets().map(item => item.color));
  protected readonly total = computed(() => sumCents(this.buckets().map(item => item.value)));
  protected readonly formatBRL = formatBRL;
  protected readonly percent = percent;
  protected readonly legend = { show: false };
  protected readonly plot = { pie: { customScale: 0.8, donut: { size: '77.5%' }, expandOnClick: false } };
  protected readonly dataLabels = { enabled: false };
  protected readonly stroke = computed(() => ({ width: 3, colors: [this.theme.dark() ? '#1a1a1a' : '#FFFFFF'] }));
  protected readonly tooltip = {
    custom: ({ seriesIndex }: { seriesIndex: number }) => {
      const item = this.buckets()[seriesIndex];
      const tooltip = document.createElement('div');
      tooltip.className = 'chart-tooltip';
      if (item) {
        for (const text of [item.categoryName, formatBRL(item.value), item.percent.toFixed(1) + '% da renda']) {
          const line = document.createElement('div');
          line.textContent = text;
          tooltip.append(line);
        }
      }
      return tooltip;
    },
  };
}
