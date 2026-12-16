import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { Expense, Finance, Summary } from '../../core/finance';
import { currentPeriod } from '../../core/period';
import { DashboardStore, initialPeriod } from './dashboard.store';
import { sortExpenses } from './expenses';

const pending: Expense = { id: 'pending', categoryId: 'test', value: 25n, status: 'PENDING' };
const paid: Expense = { id: 'paid', categoryId: 'test', value: 90n, status: 'PAID' };

describe('estado do painel mensal', () => {
  it('avança um mês somente quando há despesas e todas estão pagas', () => {
    const december = { year: 2026, month: 12 };
    expect(initialPeriod(december, [])).toEqual(december);
    expect(initialPeriod(december, [paid, pending])).toEqual(december);
    expect(initialPeriod(december, [paid])).toEqual({ year: 2027, month: 1 });
  });

  it('ordena pendentes antes de pagas e usa o valor em centavos', () => {
    const larger = { ...pending, id: 'larger', value: 35n };
    expect(sortExpenses([paid, pending, larger]).map(item => item.id)).toEqual(['larger', 'pending', 'paid']);
  });

  it('descarta a resposta antiga de um filtro de período', () => {
    const first = new Subject<Summary>();
    const second = new Subject<Summary>();
    const summary = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(of({})).mockReturnValueOnce(second).mockReturnValue(of({}));
    TestBed.configureTestingModule({
      providers: [
        DashboardStore,
        { provide: Finance, useValue: { billings: () => of([]), expenses: () => of([]), categories: () => of([]), summary } },
      ],
    });
    const store = TestBed.inject(DashboardStore);
    const year = currentPeriod().year - 1;
    store.select({ year, month: 1 });
    store.select({ year, month: 2 });
    second.next({ month: 2 } as Summary);
    second.complete();
    first.next({ month: 1 } as Summary);
    first.complete();
    expect(store.summary()?.month).toBe(2);
    expect(store.loading()).toBe(false);
  });
});
