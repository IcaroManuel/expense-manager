import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, firstValueFrom, forkJoin, of, pipe, switchMap, tap } from 'rxjs';
import { Billing, Category, Expense, Finance, Summary } from '../../core/finance';
import { Notifications } from '../../core/notifications';
import { currentPeriod, Period, shiftPeriod } from '../../core/period';

interface DashboardState {
  period: Period;
  firstYear: number | null;
  loading: boolean;
  error: boolean;
  categories: Category[];
  billings: Billing[];
  expenses: Expense[];
  summary: Summary | null;
  previous: Summary | null;
}

export function initialPeriod(period: Period, expenses: readonly Expense[]): Period {
  return expenses.length && expenses.every(expense => expense.status === 'PAID') ? shiftPeriod(period, 1) : period;
}

export const DashboardStore = signalStore(
  withState((): DashboardState => ({
    period: currentPeriod(), firstYear: null, loading: true, error: false,
    categories: [], billings: [], expenses: [], summary: null, previous: null,
  })),
  withMethods((store, finance = inject(Finance), toast = inject(Notifications)) => {
    const load = rxMethod<Period>(pipe(
      tap(period => patchState(store, { period, loading: true, error: false })),
      switchMap(period => forkJoin({
        categories: finance.categories(),
        billings: finance.billings(period),
        expenses: finance.expenses(period),
        summary: finance.summary(period),
        previous: finance.summary(shiftPeriod(period, -1)).pipe(catchError(() => of(null))),
      }).pipe(
        tap(result => patchState(store, {
          ...result,
          firstYear: store.firstYear() ?? (result.expenses.length ? Math.min(period.year, currentPeriod().year) : null),
          loading: false,
        })),
        catchError(() => {
          patchState(store, {
            loading: false, error: true, billings: [], expenses: [], summary: null, previous: null,
          });
          toast.error('Erro ao carregar dados do mês');
          return EMPTY;
        }),
      )),
    ));

    return {
      async initialize(selected?: Period) {
        if (selected) {
          load(selected);
          return;
        }
        const period = currentPeriod();
        try {
          load(initialPeriod(period, await firstValueFrom(finance.expenses(period))));
        } catch {
          load(period);
        }
      },
      select(period: Period) {
        const current = store.period();
        if (period.year !== current.year || period.month !== current.month) load(period);
      },
      refresh() { load(store.period()); },
    };
  }),
);
