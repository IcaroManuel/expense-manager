import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownLeft, lucideArrowDownUp, lucideArrowUpRight, lucideEllipsis, lucidePencil, lucidePlus, lucideSearch, lucideTrash2 } from '@ng-icons/lucide';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { errorMessage } from '../../core/backend';
import { categoryColor, incomeCategoryIcon } from '../../core/category-icons';
import { Category, CategoryType, Finance } from '../../core/finance';
import { Launches } from '../../core/launches';
import { Notifications } from '../../core/notifications';
import { CategoryIcon, ConfirmationDialog, EmptyState, LoadingSkeleton, PageHeader, SectionHeader, SegmentedControl } from '../../ui/design';
import { Dialog } from '../../ui/dialog';
import { menuEndPositions } from '../../ui/menu-position';
import { CategoryColorPicker } from './category-color-picker';
import { CategoryIconPicker } from './category-icon-picker';

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });
const normalized = (value: string) => value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '');

@Component({
  selector: 'app-categories',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, Dialog, NgIcon, ReactiveFormsModule, CategoryColorPicker, CategoryIcon, CategoryIconPicker, ConfirmationDialog,
    EmptyState, LoadingSkeleton, PageHeader, SectionHeader, SegmentedControl],
  providers: [provideIcons({ lucideArrowDownLeft, lucideArrowDownUp, lucideArrowUpRight, lucideEllipsis, lucidePencil, lucidePlus, lucideSearch, lucideTrash2 })],
  templateUrl: './categories.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categories {
  protected readonly menuPositions = menuEndPositions;
  private readonly finance = inject(Finance);
  private readonly toast = inject(Notifications);
  private readonly launches = inject(Launches);
  private readonly forms = inject(FormBuilder).nonNullable;
  protected readonly type = this.launches.categoryType;
  protected readonly query = signal('');
  protected readonly descending = signal(false);
  protected readonly editing = signal<Category | null>(null);
  protected readonly deleting = signal<Category | null>(null);
  protected readonly saving = signal(false);
  protected readonly removing = signal(false);
  protected readonly incomeIcon = incomeCategoryIcon;
  protected readonly editForm = this.forms.group({ name: '', icon: 'Tag', color: this.forms.control<string>(categoryColor()) });
  protected readonly selectedIcon = toSignal(this.editForm.controls.icon.valueChanges, { initialValue: this.editForm.controls.icon.value });
  protected readonly types = [{ value: 'INCOME', label: 'Entradas' }, { value: 'EXPENSE', label: 'Saídas' }] as const;
  protected readonly state = toSignal(toObservable(this.launches.changed).pipe(
    switchMap(() => this.finance.categories().pipe(
      map(items => ({ items, loading: false, error: false })),
      catchError(() => of({ items: [], loading: false, error: true })),
      startWith({ items: [], loading: true, error: false }),
    )),
  ), { initialValue: { items: [], loading: true, error: false } });
  protected readonly counts = computed(() => {
    const items = this.state().items;
    const income = items.filter(category => category.type === 'INCOME').length;
    return { income, expense: items.length - income };
  });
  protected readonly visible = computed(() => {
    const query = normalized(this.query());
    const direction = this.descending() ? -1 : 1;
    return this.state().items.filter(category => category.type === this.type() && normalized(category.name).includes(query))
      .sort((a, b) => direction * collator.compare(a.name, b.name));
  });

  protected create() { this.launches.open({ kind: 'category', type: this.type() }); }
  protected reload() { this.launches.refresh(); }
  protected toggleSort() { this.descending.update(value => !value); }
  protected select(type: CategoryType) { this.type.set(type); }

  protected startEditing(category: Category) {
    const icon = category.type === 'INCOME' ? this.incomeIcon : category.icon || 'Tag';
    this.editForm.reset({ name: category.name, icon, color: category.color ?? categoryColor(category.icon) });
    this.editing.set(category);
  }

  protected async save() {
    const editing = this.editing();
    if (!editing || this.saving()) return;
    const { name: rawName, color, icon } = this.editForm.getRawValue();
    const name = rawName.trim();
    if (!name) return this.toast.error('Digite um nome para a categoria');

    this.saving.set(true);
    try {
      await this.finance.updateCategory(editing.id, { name, color, icon });
      this.editing.set(null);
      this.toast.show('Categoria atualizada');
      this.reload();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao atualizar categoria'));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove() {
    const category = this.deleting();
    if (!category || this.removing()) return;
    this.removing.set(true);
    try {
      await this.finance.deleteCategory(category.id);
      this.deleting.set(null);
      this.toast.show('Categoria removida');
      this.reload();
    } catch (error) {
      this.toast.error(errorMessage(error, 'Erro ao remover categoria'));
    } finally {
      this.removing.set(false);
    }
  }
}
