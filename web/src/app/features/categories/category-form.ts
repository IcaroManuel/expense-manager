import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { errorMessage } from '../../core/backend';
import { categoryColor, incomeCategoryIcon } from '../../core/category-icons';
import { CategoryType, Finance } from '../../core/finance';
import { Launches } from '../../core/launches';
import { Notifications } from '../../core/notifications';
import { Dialog } from '../../ui/dialog';
import { Select } from '../../ui/select';
import { CategoryColorPicker } from './category-color-picker';
import { CategoryIconPicker } from './category-icon-picker';

@Component({
  selector: 'app-category-form',
  imports: [CategoryColorPicker, CategoryIconPicker, Dialog, ReactiveFormsModule, Select],
  templateUrl: './category-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryForm implements OnInit {
  readonly type = input.required<CategoryType>();
  protected readonly launches = inject(Launches);
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  private readonly forms = inject(FormBuilder).nonNullable;

  protected readonly submitting = signal(false);
  protected readonly form = this.forms.group({
    name: '', type: this.forms.control<CategoryType>('EXPENSE'), icon: 'Tag', color: this.forms.control<string>(categoryColor()),
  });
  private readonly selectedType = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  private readonly chosenIcon = toSignal(this.form.controls.icon.valueChanges, { initialValue: this.form.controls.icon.value });
  protected readonly isExpense = computed(() => this.selectedType() === 'EXPENSE');
  protected readonly displayIcon = computed(() => this.isExpense() ? this.chosenIcon() : incomeCategoryIcon);
  protected readonly types = [{ value: 'INCOME', label: 'Entrada' }, { value: 'EXPENSE', label: 'Saída' }];

  ngOnInit() { this.form.controls.type.setValue(this.type()); }

  protected async create() {
    if (this.submitting()) return;
    const form = this.form.getRawValue();
    const name = form.name.trim();
    if (!name) return this.toast.error('Digite um nome para a categoria');

    this.submitting.set(true);
    try {
      await this.finance.createCategory({ ...form, name, icon: this.displayIcon() });
      this.toast.show('Categoria criada');
      this.launches.close();
      this.launches.refresh();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao criar categoria'));
    } finally {
      this.submitting.set(false);
    }
  }
}
