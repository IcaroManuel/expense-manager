import { Injectable, signal } from '@angular/core';
import { Billing, CategoryType, Expense } from './finance';
import { Period } from './period';

export type LaunchKind = 'income' | 'expense' | 'category';
export type Launch =
  | { kind: 'income'; period: Period; flexible: boolean; entry?: Billing }
  | { kind: 'expense'; period: Period; flexible: boolean; entry?: Expense }
  | { kind: 'category'; type: CategoryType };

@Injectable({ providedIn: 'root' })
export class Launches {
  readonly request = signal<Launch | null>(null);
  readonly invoicePeriod = signal<Period | null>(null);
  readonly sheet = signal(false);
  readonly categoryType = signal<CategoryType>('EXPENSE');
  private readonly revision = signal(0);
  readonly changed = this.revision.asReadonly();

  open(request: Launch) {
    this.sheet.set(false);
    this.request.set(request);
  }

  close() {
    this.request.set(null);
  }

  refresh() {
    this.revision.update(value => value + 1);
  }
}
