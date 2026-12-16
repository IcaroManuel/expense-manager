import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { Category, Finance } from '../../core/finance';
import { Launch, Launches } from '../../core/launches';
import { MONTHS_PT } from '../../core/labels';
import { centsFromInput, decimalFromCents } from '../../core/money';
import { Notifications } from '../../core/notifications';
import { Dialog } from '../../ui/dialog';
import { Select } from '../../ui/select';
import { MonthSelector } from './month-selector';

@Component({
  selector: 'app-billings',
  imports: [Dialog, MonthSelector, NgxMaskDirective, ReactiveFormsModule, Select],
  providers: [provideNgxMask()],
  templateUrl: './billings.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Billings implements OnInit {
  readonly request = input.required<Extract<Launch, { kind: 'income' }>>();
  readonly catalog = input.required<{ categories: Category[]; loading: boolean; error: boolean }>();
  protected readonly period = linkedSignal(() => this.request().period);
  protected readonly months = MONTHS_PT;
  protected readonly launches = inject(Launches);
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  protected readonly options = computed(() => this.catalog().categories.filter(item => item.type === 'INCOME').map(item => ({ value: item.id, label: item.name })));
  protected readonly form = inject(FormBuilder).nonNullable.group({ categoryId: '', description: '', value: '', recurring: false });
  protected readonly submitting = signal(false);

  ngOnInit() {
    const entry = this.request().entry;
    if (entry) this.form.setValue({
      categoryId: entry.categoryId, description: entry.description ?? '',
      value: decimalFromCents(entry.value).replace('.', ','), recurring: Boolean(entry.recurring),
    });
  }

  protected async submit() {
    if (this.submitting()) return;
    const form = this.form.getRawValue();
    const value = centsFromInput(form.value);
    if (!form.categoryId || value <= 0n) return this.toast.error('Selecione uma categoria e preencha um valor (> 0).');

    const description = form.description.trim() || null;
    const period = this.period();
    const entry = this.request().entry;
    this.submitting.set(true);
    try {
      if (entry) await this.finance.updateBilling(entry.id, { value, description }, period);
      else await this.finance.createBilling({ ...form, description, value }, period);
      this.toast.show(entry ? 'Entrada atualizada' : 'Entrada adicionada');
      this.launches.close();
      this.launches.refresh();
    } catch {
      this.toast.error('Erro ao salvar');
    } finally {
      this.submitting.set(false);
    }
  }
}
