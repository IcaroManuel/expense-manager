import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { BrnSelectTrigger } from '@spartan-ng/brain/select';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal } from '@spartan-ng/helm/select';

export interface SelectOption<T extends string = string> { value: T; label: string }

@Component({
  selector: 'app-select',
  imports: [BrnSelectTrigger, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, NgIcon, ReactiveFormsModule],
  providers: [provideIcons({ lucideChevronDown })],
  template: `
    @if (control(); as field) {
      <div hlmSelect [formControl]="field" [sideOffset]="4" scrollStrategy="reposition">
        <button brnSelectTrigger type="button" [id]="idForTrigger() || generatedId" [attr.data-testid]="testId()"
          [attr.aria-label]="label()" class="helm-select-trigger">
          <span class="truncate">{{ display(field.value) }}</span>
          <ng-icon name="lucideChevronDown" size="16" class="shrink-0 opacity-50" />
        </button>
        <hlm-select-content *hlmSelectPortal class="helm-select-content">
          @for (option of options(); track option.value) {
            <hlm-select-item [value]="option.value">{{ option.label }}</hlm-select-item>
          }
        </hlm-select-content>
      </div>
    } @else {
      <div hlmSelect [value]="value()" (valueChange)="change($event)" [disabled]="disabled()"
        [sideOffset]="8" [align]="mode() === 'period' ? 'center' : 'start'" scrollStrategy="reposition">
        <button brnSelectTrigger type="button" [id]="idForTrigger() || generatedId" [attr.data-testid]="testId()"
          [attr.aria-label]="label()" [class]="mode() === 'period' ? 'helm-select-period' : mode() === 'year' ? 'helm-select-year' : 'helm-select-trigger'">
          <span class="truncate">{{ display(value()) }}</span>
          <ng-icon name="lucideChevronDown" size="14" class="shrink-0 opacity-50 transition-transform" />
        </button>
        <hlm-select-content *hlmSelectPortal class="helm-select-content" [class.helm-select-period-content]="mode() !== 'form'">
          @for (option of options(); track option.value) {
            <hlm-select-item [value]="option.value">{{ option.label }}</hlm-select-item>
          }
        </hlm-select-content>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Select<T extends string> {
  private static nextId = 0;
  protected readonly generatedId = 'select-' + ++Select.nextId;
  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly control = input<FormControl<T>>();
  readonly value = input<T>();
  readonly disabled = input(false);
  readonly placeholder = input('');
  readonly label = input<string>();
  readonly testId = input<string>();
  readonly idForTrigger = input('');
  readonly mode = input<'form' | 'period' | 'year'>('form');
  readonly selected = output<T>();

  protected display(value: T | null | undefined) {
    return this.options().find(option => option.value === value)?.label ?? (value || this.placeholder());
  }

  protected change(value: T | null | undefined) {
    if (value != null) this.selected.emit(value);
  }
}
