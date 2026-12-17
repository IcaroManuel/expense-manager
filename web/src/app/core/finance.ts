import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { Backend } from './backend';
import { centsFromDecimal, wireValue } from './money';
import { Period } from './period';

type Decimal = string | number;
export type CategoryType = 'INCOME' | 'EXPENSE';
export type ExpenseStatus = 'PENDING' | 'PAID';
export type Scope = 'month' | 'all';

export interface Category { id: string; name: string; type: CategoryType; icon?: string; color?: string }
interface Entry { id: string; categoryId: string; value: bigint; recurring?: boolean }
export interface Billing extends Entry { description?: string | null }
export interface Expense extends Entry {
  dueDateRequired?: boolean;
  status: ExpenseStatus;
  date?: string | null;
  endYear?: number | null;
  endMonth?: number | null;
}
export interface CategoryBucket { categoryId: string; categoryName: string; value: bigint; color?: string }
export interface Totals { totalIncome: bigint; totalExpenses: bigint; balance: bigint }
export interface Summary extends Totals {
  year: number;
  month: number;
  totalPaid: bigint;
  totalPending: bigint;
  committedPercentage: number;
  expensesByCategory: CategoryBucket[];
  incomeByCategory: CategoryBucket[];
}
export interface AnnualSummary {
  months: Summary[];
  totals: Totals & { worstMonth: number | null; bestMonth: number | null };
  expensesByCategory: CategoryBucket[];
  incomeByCategory: CategoryBucket[];
}
type Wire<T extends { value: bigint }> = Omit<T, 'value'> & { value: Decimal };
type WireTotals = { [K in keyof Totals]: Decimal };
type WireSummary = Omit<Summary, keyof Totals | 'totalPaid' | 'totalPending' | 'expensesByCategory' | 'incomeByCategory'> & WireTotals & {
  totalPaid: Decimal;
  totalPending: Decimal;
  expensesByCategory?: Wire<CategoryBucket>[];
  incomeByCategory?: Wire<CategoryBucket>[];
};
type WireAnnual = Omit<AnnualSummary, 'months' | 'totals' | 'expensesByCategory' | 'incomeByCategory'> & {
  months: WireSummary[];
  totals: WireTotals & { worstMonth: number | null; bestMonth: number | null };
  expensesByCategory?: Wire<CategoryBucket>[];
  incomeByCategory?: Wire<CategoryBucket>[];
};

function normalizeValue<T extends { value: bigint }>(row: Wire<T>): T {
  return { ...row, value: centsFromDecimal(row.value) } as T;
}

function normalizeTotals(totals: WireTotals): Totals {
  return {
    balance: centsFromDecimal(totals.balance),
    totalIncome: centsFromDecimal(totals.totalIncome),
    totalExpenses: centsFromDecimal(totals.totalExpenses),
  };
}

function normalizeSummary(summary: WireSummary): Summary {
  return {
    ...summary,
    ...normalizeTotals(summary),
    totalPaid: centsFromDecimal(summary.totalPaid),
    totalPending: centsFromDecimal(summary.totalPending),
    expensesByCategory: summary.expensesByCategory?.map(normalizeValue<CategoryBucket>) ?? [],
    incomeByCategory: summary.incomeByCategory?.map(normalizeValue<CategoryBucket>) ?? [],
  };
}

export interface BillingInput { categoryId: string; description: string | null; value: bigint; recurring: boolean }
export interface ExpenseInput {
  categoryId: string; value: bigint; status: ExpenseStatus;
  date: string | null; endYear: number | null; endMonth: number | null;
}

@Injectable({ providedIn: 'root' })
export class Finance {
  private readonly backend = inject(Backend);

  categories() { return this.backend.get<Category[]>('/categories'); }
  createCategory(input: Pick<Category, 'name' | 'type' | 'icon' | 'color'>) { return this.backend.post<Category>('/categories', input); }
  updateCategory(id: string, input: Pick<Category, 'name' | 'color' | 'icon'>) { return this.backend.patch<Category>('/categories/' + id, input); }
  deleteCategory(id: string) { return this.backend.delete('/categories/' + id); }

  billings(period: Period) {
    return this.backend.get<Wire<Billing>[]>('/billings', { ...period }).pipe(map(rows => rows.map(normalizeValue<Billing>)));
  }
  expenses(period: Period) {
    return this.backend.get<Wire<Expense>[]>('/expenses', { ...period }).pipe(map(rows => rows.map(normalizeValue<Expense>)));
  }
  summary(period: Period) {
    return this.backend.get<WireSummary>('/summary', { ...period }).pipe(map(normalizeSummary));
  }
  annual(year: number) {
    return this.backend.get<WireAnnual>('/summary/annual', { year }).pipe(map(data => ({
      months: data.months.map(normalizeSummary),
      totals: { ...data.totals, ...normalizeTotals(data.totals) },
      expensesByCategory: data.expensesByCategory?.map(normalizeValue<CategoryBucket>) ?? [],
      incomeByCategory: data.incomeByCategory?.map(normalizeValue<CategoryBucket>) ?? [],
    })));
  }

  createBilling(input: BillingInput, period: Period) {
    return this.backend.post('/billings', { ...input, ...period, value: wireValue(input.value) });
  }
  updateBilling(id: string, input: Pick<BillingInput, 'value' | 'description'>, period: Period) {
    return this.backend.patch('/billings/' + id, { ...input, value: wireValue(input.value) }, { ...period });
  }
  removeBilling(id: string, period: Period, scope: Scope) {
    return this.backend.delete('/billings/' + id, { ...period, scope });
  }
  createExpense(input: Omit<ExpenseInput, 'status'>, period: Period) {
    return this.backend.post('/expenses', { ...input, ...period, value: wireValue(input.value) });
  }
  updateExpense(id: string, input: ExpenseInput, period: Period) {
    return this.backend.patch('/expenses/' + id, { ...input, value: wireValue(input.value) }, { ...period });
  }
  toggleExpense(expense: Expense, period: Period) {
    return this.backend.patch('/expenses/' + expense.id, { status: expense.status === 'PAID' ? 'PENDING' : 'PAID' }, { ...period });
  }
  removeExpense(id: string, period: Period, scope: Scope) {
    return this.backend.delete('/expenses/' + id, { ...period, scope });
  }
}
