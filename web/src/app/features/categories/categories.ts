import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEllipsis, lucidePencil, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/backend';
import { Category, CategoryType, Finance } from '../../core/finance';
import { Notifications } from '../../core/notifications';
import { menuEndPositions } from '../../ui/menu-position';
import { Dialog } from '../../ui/dialog';
import { Select } from '../../ui/select';

import { categoryIcons, categoryIconAssets } from '../../core/category-icons';

@Component({
  selector: 'app-categories',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, Dialog, NgIcon, ReactiveFormsModule, Select],
  providers: [provideIcons({ ...categoryIconAssets, lucideEllipsis, lucidePencil, lucidePlus, lucideTrash2 })],
  templateUrl: './categories.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categories implements OnInit {
  protected readonly menuPositions = menuEndPositions;
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  private readonly forms = inject(FormBuilder).nonNullable;
  private readonly categories = signal<Category[]>([]);

  protected readonly loading = signal(true);
  protected readonly open = signal(false);
  protected readonly editing = signal<Category | null>(null);
  protected readonly submitting = signal(false);
  protected readonly savingName = signal(false);
  protected readonly form = this.forms.group({ name: '', type: this.forms.control<CategoryType>('EXPENSE'), icon: 'Tag' });
  protected readonly rename = this.forms.control('');
  protected readonly icons = Object.entries(categoryIcons).map(([name, data]) => ({ name, ...data }));
  protected readonly types = [{ value: 'INCOME', label: 'Entrada' }, { value: 'EXPENSE', label: 'Saída' }];
  protected readonly groups = computed(() => [
    { label: 'Saídas', empty: 'Nenhuma categoria de saída criada.', items: this.categories().filter(category => category.type === 'EXPENSE') },
    { label: 'Entradas', empty: 'Nenhuma categoria de entrada criada.', items: this.categories().filter(category => category.type === 'INCOME') },
  ]);

  ngOnInit() { void this.refresh(); }

  private async refresh() {
    this.loading.set(true);
    try {
      this.categories.set(await firstValueFrom(this.finance.categories()));
    } catch {
      this.toast.error('Erro ao carregar categorias');
    } finally {
      this.loading.set(false);
    }
  }

  protected async create() {
    if (this.submitting()) return;
    const form = this.form.getRawValue();
    const name = form.name.trim();
    if (!name) return this.toast.error('Digite um nome para a categoria');

    this.submitting.set(true);
    try {
      await this.finance.createCategory({ ...form, name });
      this.toast.show('Categoria criada');
      this.open.set(false);
      this.form.reset();
      await this.refresh();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao criar categoria'));
    } finally {
      this.submitting.set(false);
    }
  }

  protected startEditing(category: Category) {
    this.rename.setValue(category.name);
    this.editing.set(category);
  }

  protected async saveName() {
    const editing = this.editing();
    if (!editing || this.savingName()) return;
    const name = this.rename.value.trim();
    if (!name) return this.toast.error('Digite um nome para a categoria');

    this.savingName.set(true);
    try {
      await this.finance.renameCategory(editing.id, name);
      this.categories.update(items => items.map(item => item.id === editing.id ? { ...item, name } : item));
      this.editing.set(null);
      this.toast.show('Nome da categoria atualizado');
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao atualizar categoria'));
    } finally {
      this.savingName.set(false);
    }
  }

  protected async remove(category: Category) {
    try {
      await this.finance.deleteCategory(category.id);
      this.toast.show('Categoria removida');
      await this.refresh();
    } catch {
      this.toast.error('Erro ao remover categoria');
    }
  }
}
