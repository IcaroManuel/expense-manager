import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideClock, lucideEllipsis, lucidePencil, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { errorMessage } from '../../core/backend';
import { Expense, ExpenseStatus, Finance, Scope } from '../../core/finance';
import { EXPENSE_COLOR_PALETTE, EXPENSE_STATUS_LABEL, MONTHS_PT } from '../../core/labels';
import { centsFromInput, decimalFromCents, formatBRL, sumCents } from '../../core/money';
import { Notifications } from '../../core/notifications';
import { currentPeriod, inputDate } from '../../core/period';
import { categoryIconAssets, categoryIcons } from '../../core/category-icons';
import { menuEndPositions } from '../../ui/menu-position';
import { Dialog } from '../../ui/dialog';
import { Select } from '../../ui/select';
import { DashboardStore } from './dashboard.store';

const DEFAULT_COLOR = EXPENSE_COLOR_PALETTE[0].value;

export function sortExpenses(expenses: readonly Expense[]) {
  return [...expenses].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'PAID' ? 1 : -1;
    return a.value === b.value ? 0 : a.value > b.value ? -1 : 1;
  });
}

@Component({
  selector: 'app-expenses',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, Dialog, NgIcon, NgxMaskDirective, ReactiveFormsModule, Select],
  providers: [provideNgxMask(), provideIcons({ ...categoryIconAssets, lucideCheck, lucideClock, lucideEllipsis, lucidePencil, lucidePlus, lucideTrash2 })],
  templateUrl: './expenses.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Expenses {
  protected readonly menuPositions = menuEndPositions;
  protected readonly store = inject(DashboardStore);
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);

  protected readonly formatBRL = formatBRL;
  protected readonly total = computed(() => sumCents(this.store.expenses().map(item => item.value)));
  protected readonly sorted = computed(() => sortExpenses(this.store.expenses()));
  protected readonly categories = computed(() => this.store.categories().filter(item => item.type === 'EXPENSE'));
  protected readonly options = computed(() => this.categories().map(item => ({ value: item.id, label: item.name })));
  protected readonly statuses = [{ value: 'PENDING', label: 'Pendente' }, { value: 'PAID', label: 'Paga' }];
  protected readonly statusLabel = EXPENSE_STATUS_LABEL;
  protected readonly colors = EXPENSE_COLOR_PALETTE;
  protected readonly months = MONTHS_PT.map((label, index) => ({ value: String(index + 1), label }));
  protected readonly years = [
    ...Array.from({ length: 5 }, (_, index) => {
      const year = String(currentPeriod().year + index);
      return { value: year, label: year };
    }),
    { value: 'other', label: 'Outro...' },
  ];
  protected readonly open = signal(false);
  protected readonly submitting = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly hasEndDate = signal(false);
  protected readonly customYear = signal(false);
  private readonly forms = inject(FormBuilder).nonNullable;
  protected readonly form = this.forms.group({
    categoryId: '', value: '', status: this.forms.control<ExpenseStatus>('PENDING'),
    color: this.forms.control<string>(DEFAULT_COLOR), date: '', endYear: '', endMonth: '',
  });

  protected icon(id: string) {
    const name = this.categories().find(item => item.id === id)?.icon;
    return categoryIcons[name as keyof typeof categoryIcons]?.icon ?? 'lucideTag';
  }

  protected name(id: string) {
    return this.categories().find(item => item.id === id)?.name ?? id;
  }

  protected start(item?: Expense) {
    this.form.reset();
    this.editingId.set(item?.id ?? null);
    this.hasEndDate.set(Boolean(item?.endYear && item?.endMonth));
    this.customYear.set(false);
    if (item) {
      const endYear = item.endYear ? String(item.endYear) : '';
      this.customYear.set(Boolean(endYear && !this.years.some(year => year.value === endYear)));
      this.form.setValue({
        categoryId: item.categoryId, value: decimalFromCents(item.value).replace('.', ','), status: item.status,
        color: item.color || DEFAULT_COLOR, date: inputDate(item.date),
        endYear, endMonth: item.endMonth ? String(item.endMonth) : '',
      });
    }
    this.open.set(true);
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
    const value = centsFromInput(form.value);
    if (!form.categoryId || value <= 0n) return this.toast.error('Selecione uma categoria e preencha um valor (> 0).');
    if (this.hasEndDate() && (!form.endYear || !form.endMonth)) return this.toast.error('Selecione mês e ano de término.');

    const payload = {
      categoryId: form.categoryId, value, status: form.status, color: form.color, date: form.date || null,
      endYear: this.hasEndDate() ? Number(form.endYear) : null,
      endMonth: this.hasEndDate() ? Number(form.endMonth) : null,
    };
    this.submitting.set(true);
    try {
      const id = this.editingId();
      if (id) await this.finance.updateExpense(id, payload, this.store.period());
      else await this.finance.createExpense(payload, this.store.period());
      this.toast.show(id ? 'Despesa atualizada' : 'Despesa adicionada');
      this.open.set(false);
      this.store.refresh();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao salvar'));
    } finally {
      this.submitting.set(false);
    }
  }

  protected async remove(item: Expense, scope: Scope) {
    try {
      await this.finance.removeExpense(item.id, this.store.period(), scope);
      this.toast.show(scope === 'all' ? 'Removida permanentemente' : 'Removida deste mês');
      this.store.refresh();
    } catch {
      this.toast.error('Erro ao remover');
    }
  }

  protected async toggle(item: Expense) {
    try {
      await this.finance.toggleExpense(item, this.store.period());
      this.store.refresh();
    } catch {
      this.toast.error('Erro ao atualizar status');
    }
  }
}
