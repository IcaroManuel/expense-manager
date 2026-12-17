import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { categoryColors } from '../../core/category-icons';
import { CategoryIcon } from '../../ui/design';

@Component({
  selector: 'app-category-color-picker',
  imports: [CategoryIcon, NgIcon],
  providers: [provideIcons({ lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="min-w-0 space-y-2" [disabled]="disabled()">
      <legend class="app-label">Cor da categoria</legend>
      <div class="grid grid-cols-4 gap-2 sm:grid-cols-7">
        @for (color of colors; track color.value) {
          @let selected = control().value === color.value;
          <button type="button" class="flex min-h-11 items-center justify-center rounded-xl border border-border disabled:opacity-60"
            [style.background-color]="color.value" [attr.aria-label]="color.label" [attr.aria-pressed]="selected"
            [title]="color.label" (click)="control().setValue(color.value)">
            @if (selected) {
              <span class="flex size-6 items-center justify-center rounded-full bg-surface text-foreground" aria-hidden="true">
                <ng-icon name="lucideCheck" size="16" />
              </span>
            }
          </button>
        }
      </div>
      <div class="app-row text-xs text-muted-foreground">
        <app-category-icon [name]="icon()" [color]="control().value" /> Prévia do ícone
      </div>
    </fieldset>
  `,
})
export class CategoryColorPicker {
  readonly control = input.required<FormControl<string>>();
  readonly icon = input<string | undefined>();
  readonly disabled = input(false);
  protected readonly colors = Object.values(categoryColors);
}
