import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { MONTHS_PT } from '../../core/labels';
import { currentPeriod, Period, shiftPeriod } from '../../core/period';
import { Select } from '../../ui/select';

@Component({
  selector: 'app-month-selector',
  host: { class: 'block' },
  imports: [NgIcon, Select],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  templateUrl: './month-selector.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthSelector {
  readonly period = input.required<Period>();
  readonly firstYear = input<number | null>(null);
  readonly loading = input(false);
  readonly selected = output<Period>();

  private readonly thisYear = currentPeriod().year;
  protected readonly months = MONTHS_PT.map((label, index) => ({ value: String(index + 1), label }));
  protected readonly years = computed(() => {
    const first = Math.min(this.firstYear() ?? this.thisYear - 4, this.period().year);
    const last = Math.max(this.thisYear + 10, this.period().year);
    return Array.from({ length: last + 1 - first }, (_, index) => {
      const year = String(first + index);
      return { value: year, label: year };
    });
  });

  protected move(offset: number) {
    this.selected.emit(shiftPeriod(this.period(), offset));
  }

  protected select(key: keyof Period, value: string) {
    this.selected.emit({ ...this.period(), [key]: Number(value) });
  }
}
