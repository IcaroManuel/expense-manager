import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownLeft, lucideArrowUpRight, lucideCalendarDays, lucideChartNoAxesCombined, lucideChevronRight } from '@ng-icons/lucide';
import { catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { Finance } from '../../core/finance';
import { hasMovements } from '../../core/financial-view';
import { Launches } from '../../core/launches';
import { MONTHS_PT } from '../../core/labels';
import { currentPeriod } from '../../core/period';
import { EmptyState, LoadingSkeleton, Money, PageHeader, SectionHeader } from '../../ui/design';
import { ProfileLink } from '../../ui/profile-link';
import { Select } from '../../ui/select';
import { BalanceCard } from '../dashboard/summary-cards';

@Component({
  selector: 'app-home',
  imports: [RouterLink, NgIcon, BalanceCard, EmptyState, LoadingSkeleton, Money, PageHeader, ProfileLink, SectionHeader, Select],
  providers: [provideIcons({ lucideArrowDownLeft, lucideArrowUpRight, lucideCalendarDays, lucideChartNoAxesCombined, lucideChevronRight })],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly finance = inject(Finance);
  protected readonly launches = inject(Launches);
  protected readonly reference = currentPeriod();
  protected readonly monthNames = MONTHS_PT;
  protected readonly year = signal(String(this.reference.year));
  protected readonly years = Array.from({ length: 6 }, (_, index) => {
    const year = String(this.reference.year + 1 - index);
    return { value: year, label: year };
  });
  protected readonly summary = toSignal(toObservable(this.launches.changed).pipe(
    switchMap(() => this.finance.summary(this.reference).pipe(
      map(value => ({ value, loading: false, error: false })),
      catchError(() => of({ value: null, loading: false, error: true })),
      startWith({ value: null, loading: true, error: false }),
    )),
  ), { initialValue: { value: null, loading: true, error: false } });
  protected readonly invoices = toSignal(combineLatest([toObservable(this.year), toObservable(this.launches.changed)]).pipe(
    switchMap(([year]) => this.finance.annual(Number(year)).pipe(
      map(data => ({
        items: data.months.filter(item => hasMovements(item) || this.isCurrent(item.year, item.month))
          .sort((a, b) => b.month - a.month),
        loading: false, error: false,
      })),
      catchError(() => of({ items: [], loading: false, error: true })),
      startWith({ items: [], loading: true, error: false }),
    )),
  ), { initialValue: { items: [], loading: true, error: false } });

  protected isCurrent(year: number, month: number) {
    return year === this.reference.year && month === this.reference.month;
  }

  protected add(kind: 'income' | 'expense') {
    this.launches.open({ kind, period: this.reference, flexible: true });
  }
}
