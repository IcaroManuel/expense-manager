import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { errorMessage } from '../../core/backend';
import { Category, Expense, ExpenseStatus, Finance } from '../../core/finance';
import { EXPENSE_COLOR_PALETTE, MONTHS_PT } from '../../core/labels';
import { Launch, Launches } from '../../core/launches';
import { centsFromInput, decimalFromCents } from '../../core/money';
import { Notifications } from '../../core/notifications';
import { currentPeriod, inputDate } from '../../core/period';
import { Dialog } from '../../ui/dialog';
import { Select } from '../../ui/select';
import { MonthSelector } from './month-selector';

const DEFAULT_COLOR = EXPENSE_COLOR_PALETTE[0].value;

export function sortExpenses(expenses: readonly Expense[]) {
  return [...expenses].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'PAID' ? 1 : -1;
    return a.value === b.value ? 0 : a.value > b.value ? -1 : 1;
  });
}

@Component({
  selector: 'app-expenses',
  imports: [Dialog, MonthSelector, NgIcon, NgxMaskDirective, ReactiveFormsModule, Select],
  providers: [provideNgxMask(), provideIcons({ lucideX })],
  templateUrl: './expenses.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Expenses implements OnInit {
  readonly request = input.required<Extract<Launch, { kind: 'expense' }>>();
  readonly catalog = input.required<{ categories: Category[]; loading: boolean; error: boolean }>();
  protected readonly period = linkedSignal(() => this.request().period);
  protected readonly dueDateRequired = computed(() => {
    const entry = this.request().entry;
    return !entry || entry.dueDateRequired === true;
  });
  protected readonly launches = inject(Launches);
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  protected readonly options = computed(() => this.catalog().categories.filter(item => item.type === 'EXPENSE').map(item => ({ value: item.id, label: item.name })));
  protected readonly statuses = [{ value: 'PENDING', label: 'Pendente' }, { value: 'PAID', label: 'Paga' }];
  protected readonly colors = EXPENSE_COLOR_PALETTE;
  protected readonly monthNames = MONTHS_PT;
  protected readonly months = MONTHS_PT.map((label, index) => ({ value: String(index + 1), label }));
  protected readonly years = [
    ...Array.from({ length: 5 }, (_, index) => {
      const year = String(currentPeriod().year + index);
      return { value: year, label: year };
    }),
    { value: 'other', label: 'Outro...' },
  ];
  protected readonly submitting = signal(false);
  protected readonly hasEndDate = signal(false);
  protected readonly customYear = signal(false);
  private readonly forms = inject(FormBuilder).nonNullable;
  protected readonly form = this.forms.group({
    categoryId: '', value: '', status: this.forms.control<ExpenseStatus>('PENDING'),
    color: this.forms.control<string>(DEFAULT_COLOR), date: '', endYear: '', endMonth: '',
  });

  ngOnInit() {
    const item = this.request().entry;
    if (!item) return;
    const endYear = item.endYear ? String(item.endYear) : '';
    this.hasEndDate.set(Boolean(item.endYear && item.endMonth));
    this.customYear.set(Boolean(endYear && !this.years.some(year => year.value === endYear)));
    this.form.setValue({
      categoryId: item.categoryId, value: decimalFromCents(item.value).replace('.', ','), status: item.status,
      color: item.color || DEFAULT_COLOR, date: inputDate(item.date),
      endYear, endMonth: item.endMonth ? String(item.endMonth) : '',
    });
  }

  protected toggleEnd() {
    this.hasEndDate.update(value => !value);
    this.form.patchValue({ endYear: '', endMonth: '' });
  }

  protected yearSelected(year: string) {
    this.customYear.set(year === 'other');
    this.form.controls.endYear.setValue(year === 'other' ? '' : year);
  }

  protected async submit() {
    if (this.submitting()) return;
    const form = this.form.getRawValue();
    if (this.dueDateRequired() && !form.date) {
      this.form.controls.date.markAsTouched();
      return;
    }
    const value = centsFromInput(form.value);
    if (!form.categoryId || value <= 0n) return this.toast.error('Selecione uma categoria e preencha um valor (> 0).');
    if (this.hasEndDate() && (!form.endYear || !form.endMonth)) return this.toast.error('Selecione mês e ano de término.');

    const payload = {
      categoryId: form.categoryId, value, color: form.color, date: form.date || null,
      endYear: this.hasEndDate() ? Number(form.endYear) : null,
      endMonth: this.hasEndDate() ? Number(form.endMonth) : null,
    };
    this.submitting.set(true);
    try {
      const id = this.request().entry?.id;
      if (id) await this.finance.updateExpense(id, { ...payload, status: form.status }, this.period());
      else await this.finance.createExpense(payload, this.period());
      this.toast.show(id ? 'Despesa atualizada' : 'Despesa adicionada');
      this.launches.close();
      this.launches.refresh();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao salvar'));
    } finally {
      this.submitting.set(false);
    }
  }
}
