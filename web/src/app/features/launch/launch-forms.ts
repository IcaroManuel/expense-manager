import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { Finance } from '../../core/finance';
import { Launches } from '../../core/launches';
import { Billings } from '../dashboard/billings';
import { Expenses } from '../dashboard/expenses';
import { CategoryForm } from '../categories/category-form';

@Component({
  selector: 'app-launch-forms',
  imports: [Billings, Expenses, CategoryForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (launches.request(); as request) {
      @switch (request.kind) {
        @case ('income') { <app-billings [request]="request" [catalog]="catalog()" /> }
        @case ('expense') { <app-expenses [request]="request" [catalog]="catalog()" /> }
        @case ('category') { <app-category-form [type]="request.type" /> }
      }
    }
  `,
})
export class LaunchForms {
  protected readonly launches = inject(Launches);
  private readonly finance = inject(Finance);
  protected readonly catalog = toSignal(toObservable(this.launches.request).pipe(
    switchMap(request => request && request.kind !== 'category' ? this.finance.categories().pipe(
      map(categories => ({ categories, loading: false, error: false })),
      catchError(() => of({ categories: [], loading: false, error: true })),
      startWith({ categories: [], loading: true, error: false }),
    ) : of({ categories: [], loading: false, error: false })),
  ), { initialValue: { categories: [], loading: true, error: false } });
}
