import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import 'apexcharts/donut';
import 'apexcharts/features/keyboard';
import { ApexChart, ChartCoreComponent } from 'ng-apexcharts';
import { categoryColor } from '../../core/category-icons';
import { CategoryBucket } from '../../core/finance';
import { formatBRL, percent } from '../../core/money';
import { Theme } from '../../core/theme';
import { Money } from '../../ui/design';

@Component({
  selector: 'app-spending-chart',
  imports: [ChartCoreComponent, Money],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './spending-chart.html',
})
export class SpendingChart {
  readonly buckets = input.required<readonly CategoryBucket[]>();
  readonly total = input.required<bigint>();
  private readonly theme = inject(Theme);
  private readonly document = inject(DOCUMENT);
  private readonly style = computed(() => {
    this.theme.dark();
    return getComputedStyle(this.document.documentElement);
  });
  protected readonly chart = computed<ApexChart>(() => ({
    type: 'donut', height: 190, background: 'transparent', parentHeightOffset: 0,
    sparkline: { enabled: true }, animations: { enabled: false },
    foreColor: this.style().getPropertyValue('--text-secondary').trim(), toolbar: { show: false },
  }));
  protected readonly colors = computed(() => this.buckets().map(bucket => bucket.color ?? (
    bucket.categoryId ? categoryColor() : this.style().getPropertyValue('--text-secondary').trim()
  )));
  protected readonly series = computed(() => this.buckets().map(item => Number(item.value)));
  protected readonly labels = computed(() => this.buckets().map(item => item.categoryName));
  protected readonly percent = percent;
  protected readonly legend = { show: false };
  protected readonly plot = { pie: { donut: { size: '76%' }, expandOnClick: false } };
  protected readonly dataLabels = { enabled: false };
  protected readonly stroke = computed(() => ({ width: 2, colors: [this.style().getPropertyValue('--surface').trim()] }));
  protected readonly tooltip = {
    y: { formatter: (cents: number, options?: { seriesIndex: number }) =>
      formatBRL(this.buckets()[options?.seriesIndex ?? -1]?.value ?? BigInt(Math.round(cents))) },
  };
}
