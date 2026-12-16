import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInbox, lucideTag } from '@ng-icons/lucide';
import { categoryIconAssets, categoryIcons } from '../core/category-icons';
import { formatBRL } from '../core/money';
import { Dialog } from './dialog';

@Component({
  selector: 'app-page-container',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div class="mx-auto w-full max-w-[1200px] space-y-6 px-4 pt-5 sm:px-6 sm:pt-8 lg:px-8"><ng-content /></div>',
})
export class PageContainer {}

@Component({
  selector: 'app-page-header',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex min-w-0 items-start justify-between gap-3">
      <div class="min-w-0"><h1>{{ title() }}</h1>
        @if (description()) { <p class="mt-1 text-muted-foreground">{{ description() }}</p> }
      </div>
      <ng-content />
    </header>
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly description = input('');
}

@Component({
  selector: 'app-section-header',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2>{{ title() }}</h2><ng-content /></div>',
})
export class SectionHeader {
  readonly title = input.required<string>();
}

@Component({
  selector: 'app-money',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<span class="app-money" [style.--money-length]="text().length">{{ text() }}</span>',
})
export class Money {
  readonly value = input.required<bigint>();
  protected readonly text = computed(() => formatBRL(this.value()));
}

@Component({
  selector: 'app-financial-summary-card',
  host: { class: 'block' },
  imports: [Money, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="app-panel h-full space-y-2">
      <div class="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        @if (icon()) { <span [class]="tone()"><ng-icon [name]="icon()" size="16" /></span> }{{ label() }}
      </div>
      <app-money class="block font-semibold" [class]="tone()" [value]="value()" />
    </article>
  `,
})
export class FinancialSummaryCard {
  readonly label = input.required<string>();
  readonly value = input.required<bigint>();
  readonly tone = input('');
  readonly icon = input('');
}

@Component({
  selector: 'app-category-icon',
  imports: [NgIcon],
  providers: [provideIcons({ ...categoryIconAssets, lucideTag })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<span class="app-category-icon" [attr.data-tone]="tone()" [style.--category-color]="accent()" aria-hidden="true"><ng-icon [name]="icon()" size="19" /></span>',
})
export class CategoryIcon {
  readonly name = input<string | undefined>();
  readonly fallback = input('lucideTag');
  readonly color = input<string | undefined>();
  readonly tone = input('');
  protected readonly icon = computed(() => categoryIcons[this.name() as keyof typeof categoryIcons]?.icon ?? this.fallback());
  protected readonly accent = computed(() => {
    if (this.color() || this.tone()) return this.color() || null;
    const token = categoryIcons[this.name() as keyof typeof categoryIcons]?.accent;
    return token ? 'var(--chart-' + token + ')' : null;
  });
}

@Component({
  selector: 'app-segmented-control',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-segment" role="group" [attr.aria-label]="label()">
      @for (option of options(); track option.value) {
        <button type="button" [attr.aria-pressed]="value() === option.value" (click)="selected.emit(option.value)">{{ option.label }}</button>
      }
    </div>
  `,
})
export class SegmentedControl<T extends string> {
  readonly label = input.required<string>();
  readonly value = input.required<T>();
  readonly options = input.required<readonly { value: T; label: string }[]>();
  readonly selected = output<T>();
}

@Component({
  selector: 'app-progress-bar',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-2 w-full overflow-hidden rounded-full bg-surface-secondary" role="progressbar"
      [attr.aria-label]="label()" [attr.aria-valuenow]="progress()" aria-valuemin="0" aria-valuemax="100">
      <span class="h-full bg-primary transition-[width] duration-200" [style.width.%]="progress()"></span>
    </div>
  `,
})
export class ProgressBar {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  protected readonly progress = computed(() => Math.max(0, Math.min(100, Math.round(this.value()))));
}

@Component({
  selector: 'app-empty-state',
  host: { class: 'block' },
  imports: [NgIcon],
  providers: [provideIcons({ lucideInbox })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-panel flex flex-col items-center gap-2 py-8 text-center text-muted-foreground" [attr.role]="error() ? 'alert' : null">
      <ng-icon name="lucideInbox" size="22" /><p>{{ message() }}</p><ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly message = input.required<string>();
  readonly error = input(false);
}

@Component({
  selector: 'app-loading-skeleton',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-panel space-y-4" role="status">
      <span class="sr-only">Carregando...</span>
      <div class="h-5 w-1/3 animate-pulse rounded-lg bg-surface-secondary"></div>
      <div class="h-12 w-full animate-pulse rounded-xl bg-surface-secondary"></div>
      <div class="h-12 w-full animate-pulse rounded-xl bg-surface-secondary"></div>
    </div>
  `,
})
export class LoadingSkeleton {}

@Component({
  selector: 'app-confirmation-dialog',
  imports: [Dialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog [open]="open()" [title]="title()" [description]="description()" [busy]="busy()" (dismissed)="cancelled.emit()">
      <div class="app-dialog-footer">
        <button class="app-cancel" type="button" [disabled]="busy()" (click)="cancelled.emit()">Cancelar</button>
        <button class="app-btn bg-expense text-background" type="button" [disabled]="busy()" (click)="confirmed.emit()">{{ busy() ? 'Removendo...' : 'Remover' }}</button>
      </div>
    </app-dialog>
  `,
})
export class ConfirmationDialog {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly busy = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
