import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDownLeft, lucideArrowLeft, lucideArrowUpRight, lucideCircleCheck, lucideClock,
  lucideEllipsis, lucidePlus,
} from '@ng-icons/lucide';
import { skip } from 'rxjs';
import { errorMessage } from '../../core/backend';
import { incomeCategoryIcon } from '../../core/category-icons';
import { Billing, Expense, Finance, Scope } from '../../core/finance';
import { balanceChange } from '../../core/financial-view';
import { Launches } from '../../core/launches';
import { percent } from '../../core/money';
import { Notifications } from '../../core/notifications';
import { Period, periodFromQuery } from '../../core/period';
import { CategoryIcon, EmptyState, FinancialSummaryCard, LoadingSkeleton, Money, ProgressBar,
  SectionHeader, SegmentedControl } from '../../ui/design';
import { menuEndPositions } from '../../ui/menu-position';
import { Dialog } from '../../ui/dialog';
import { DashboardStore } from './dashboard.store';
import { sortExpenses } from './expenses';
import { MonthSelector } from './month-selector';

type Movement = { kind: 'income'; entry: Billing } | { kind: 'expense'; entry: Expense };

@Component({
  selector: 'app-dashboard',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, CategoryIcon, Dialog, EmptyState, FinancialSummaryCard, LoadingSkeleton, Money, MonthSelector, NgIcon,
    ProgressBar, RouterLink, SectionHeader, SegmentedControl],
  providers: [DashboardStore, provideIcons({ lucideArrowDownLeft, lucideArrowLeft, lucideArrowUpRight,
    lucideCircleCheck, lucideClock, lucideEllipsis, lucidePlus })],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  protected readonly incomeIcon = incomeCategoryIcon;
  protected readonly store = inject(DashboardStore);
  protected readonly launches = inject(Launches);
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly tab = signal<Movement['kind']>('income');
  protected readonly tabs = [{ value: 'income', label: 'Entradas' }, { value: 'expense', label: 'Saídas' }] as const;
  protected readonly menuPositions = menuEndPositions;
  protected readonly deleting = signal<Movement | null>(null);
  protected readonly busy = signal(false);
  protected readonly categories = computed(() => new Map(this.store.categories().map(item => [item.id, item])));
  protected readonly expenses = computed(() => sortExpenses(this.store.expenses()));
  protected readonly comparison = computed(() => {
    const summary = this.store.summary();
    return summary ? balanceChange(summary.balance, this.store.previous()?.balance) : null;
  });
  protected readonly paid = computed(() => {
    const summary = this.store.summary();
    return summary?.totalExpenses ? Math.round(percent(summary.totalPaid, summary.totalExpenses)) : 0;
  });
  protected readonly incomeShare = computed(() => {
    const summary = this.store.summary();
    const total = (summary?.totalIncome ?? 0n) + (summary?.totalExpenses ?? 0n);
    return summary && total > 0n ? Math.max(0, Math.min(100, percent(summary.totalIncome, total))) : 0;
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      void this.store.initialize(periodFromQuery(params) ?? undefined);
    });
    toObservable(this.store.period).pipe(takeUntilDestroyed()).subscribe(period => this.launches.invoicePeriod.set(period));
    toObservable(this.launches.changed).pipe(skip(1), takeUntilDestroyed()).subscribe(() => this.store.refresh());
    inject(DestroyRef).onDestroy(() => this.launches.invoicePeriod.set(null));
  }

  protected select(period: Period) {
    void this.router.navigate([], { relativeTo: this.route, queryParams: period });
  }

  protected selectTab(tab: Movement['kind']) {
    this.tab.set(tab);
  }

  protected openNew() {
    const period = this.store.period();
    this.launches.open(this.tab() === 'income' ? { kind: 'income', period, flexible: false } :
      { kind: 'expense', period, flexible: false });
  }

  protected edit(movement: Movement) {
    const period = this.store.period();
    this.launches.open({ ...movement, period, flexible: false });
  }

  protected askDelete(movement: Movement) {
    this.deleting.set(movement);
  }

  protected async togglePayment(expense: Expense) {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.finance.toggleExpense(expense, this.store.period());
      this.launches.refresh();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao atualizar pagamento'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(scope: Scope) {
    const movement = this.deleting();
    if (!movement || this.busy()) return;
    this.busy.set(true);
    try {
      const period = this.store.period();
      if (movement.kind === 'income') await this.finance.removeBilling(movement.entry.id, period, scope);
      else await this.finance.removeExpense(movement.entry.id, period, scope);
      this.toast.show(movement.kind === 'income' ? 'Entrada removida' : 'Despesa removida');
      this.deleting.set(null);
      this.launches.refresh();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao remover lançamento'));
    } finally {
      this.busy.set(false);
    }
  }
}
