import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { categoryIconAssets, categoryIcons } from '../../core/category-icons';

@Component({
  selector: 'app-category-icon-picker',
  imports: [NgIcon],
  providers: [provideIcons(categoryIconAssets)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="min-w-0 space-y-2" [disabled]="disabled()">
      <legend class="app-label">Ícone da categoria</legend>
      <div class="grid grid-cols-5 gap-2 sm:grid-cols-7">
        @for (option of options; track option.id) {
          @let selected = value() === option.id;
          <button type="button" class="app-icon-btn w-full border"
            [class]="selected ? 'border-primary bg-primary-light text-information' : 'border-border'"
            [attr.aria-label]="option.label" [title]="option.label" [attr.aria-pressed]="selected"
            (click)="picked.emit(option.id)">
            <ng-icon [name]="option.icon" size="19" aria-hidden="true" />
          </button>
        }
      </div>
    </fieldset>
  `,
})
export class CategoryIconPicker {
  readonly value = input.required<string>();
  readonly disabled = input(false);
  readonly picked = output<string>();
  protected readonly options = Object.entries(categoryIcons).map(([id, icon]) => ({ id, ...icon }));
}
