import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDollarSign, lucideEllipsis, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { Billing, Finance, Scope } from '../../core/finance';
import { centsFromInput, formatBRL, sumCents } from '../../core/money';
import { Notifications } from '../../core/notifications';
import { menuEndPositions } from '../../ui/menu-position';
import { Dialog } from '../../ui/dialog';
import { Select } from '../../ui/select';
import { DashboardStore } from './dashboard.store';
import { SummaryCards } from './summary-cards';

@Component({
  selector: 'app-billings',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, Dialog, NgIcon, NgxMaskDirective, ReactiveFormsModule, Select, SummaryCards],
  providers: [provideNgxMask(), provideIcons({ lucideDollarSign, lucideEllipsis, lucidePlus, lucideTrash2 })],
  templateUrl: './billings.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Billings {
  protected readonly menuPositions = menuEndPositions;
  protected readonly store = inject(DashboardStore);
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);

  protected readonly formatBRL = formatBRL;
  protected readonly total = computed(() => sumCents(this.store.billings().map(item => item.value)));
  protected readonly categories = computed(() => this.store.categories().filter(item => item.type === 'INCOME'));
  protected readonly options = computed(() => this.categories().map(item => ({ value: item.id, label: item.name })));
  protected readonly form = inject(FormBuilder).nonNullable.group({ categoryId: '', description: '', value: '', recurring: false });
  protected readonly open = signal(false);
  protected readonly submitting = signal(false);

  protected name(id: string) {
    return this.categories().find(item => item.id === id)?.name ?? id;
  }

  protected close() {
    this.open.set(false);
    this.form.reset();
  }

  protected async submit() {
    if (this.submitting()) return;
    const form = this.form.getRawValue();
    const value = centsFromInput(form.value);
    if (!form.categoryId || value <= 0n) return this.toast.error('Selecione uma categoria e preencha um valor (> 0).');

    this.submitting.set(true);
    try {
      await this.finance.createBilling({ ...form, description: form.description.trim() || null, value }, this.store.period());
      this.toast.show('Entrada adicionada');
      this.close();
      this.store.refresh();
    } catch {
      this.toast.error('Erro ao salvar');
    } finally {
      this.submitting.set(false);
    }
  }

  protected async remove(item: Billing, scope: Scope) {
    try {
      await this.finance.removeBilling(item.id, this.store.period(), scope);
      this.toast.show(scope === 'all' ? 'Removida permanentemente' : 'Removida deste mês');
      this.store.refresh();
    } catch {
      this.toast.error('Erro ao remover');
    }
  }
}
