import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import 'apexcharts/area';
import 'apexcharts/bar';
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
    <apx-chart-core [chart]="chart()" [series]="series()" [colors]="colors()" [xaxis]="xaxis()" [grid]="grid()"
      [yaxis]="yaxis" [stroke]="stroke()" [fill]="fill()" [dataLabels]="dataLabels" [markers]="markers()"
      [legend]="legend()" [tooltip]="tooltip()" />
  `,
})
export class AnnualChart {
  readonly months = input.required<readonly Summary[]>();
  readonly kind = input.required<'area' | 'bar'>();
  private readonly theme = inject(Theme);
  private readonly document = inject(DOCUMENT);
  private readonly palette = computed(() => {
    this.theme.dark();
    const style = getComputedStyle(this.document.documentElement);
    return ['--information', '--income', '--expense', '--border', '--text-secondary'].map(token => style.getPropertyValue(token).trim());
  });
  protected readonly chart = computed<ApexChart>(() => ({
    type: this.kind() === 'area' ? 'area' : 'bar', height: 190, background: 'transparent',
    parentHeightOffset: 0, animations: { enabled: false }, foreColor: this.palette()[4],
    toolbar: { show: false }, zoom: { enabled: false },
  }));
  protected readonly colors = computed(() => this.kind() === 'area' ? [this.palette()[0]] : this.palette().slice(1, 3));
  protected readonly series = computed(() => this.kind() === 'area'
    ? [{ name: 'Saldo', data: this.months().map(month => Number(month.balance)) }]
    : [
      { name: 'Entradas', data: this.months().map(month => Number(month.totalIncome)) },
      { name: 'Saídas', data: this.months().map(month => Number(month.totalExpenses)) },
    ]);
  protected readonly xaxis = computed<ApexXAxis>(() => ({
    categories: this.months().map(month => MONTH_SHORT_PT[month.month - 1]),
    axisBorder: { show: false }, axisTicks: { show: false }, tooltip: { enabled: false },
    labels: { trim: true, hideOverlappingLabels: true, style: { fontSize: '11px' } },
  }));
  protected readonly grid = computed<ApexGrid>(() => ({ borderColor: this.palette()[3], strokeDashArray: 3 }));
  protected readonly yaxis = { labels: { show: false }, forceNiceScale: true };
  protected readonly stroke = computed(() => ({ curve: 'smooth' as const, width: this.kind() === 'area' ? 2 : 0 }));
  protected readonly fill = computed(() => ({ opacity: this.kind() === 'area' ? 0.16 : 1 }));
  protected readonly markers = computed(() => ({ size: this.kind() === 'area' ? 3 : 0, strokeWidth: 0 }));
  protected readonly dataLabels = { enabled: false };
  protected readonly legend = computed(() => ({ show: this.kind() === 'bar', fontSize: '12px', position: 'top' as const }));
  protected readonly tooltip = computed(() => ({
    shared: true, intersect: false, y: { formatter: (cents: number, options?: { seriesIndex: number; dataPointIndex: number }) => {
      const month = this.months()[options?.dataPointIndex ?? -1];
      if (!month) return formatBRL(BigInt(Math.round(cents)));
      return formatBRL(this.kind() === 'area' ? month.balance : options?.seriesIndex === 1 ? month.totalExpenses : month.totalIncome);
    } },
  }));
}
