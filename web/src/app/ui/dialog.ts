import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import {
  BrnDialog, BrnDialogClose, BrnDialogContent, BrnDialogDescription, BrnDialogTitle,
  provideBrnDialogDefaultOptions,
} from '@spartan-ng/brain/dialog';

@Component({
  selector: 'app-dialog',
  imports: [BrnDialog, BrnDialogClose, BrnDialogContent, BrnDialogDescription, BrnDialogTitle, NgIcon],
  providers: [provideIcons({ lucideX }), provideBrnDialogDefaultOptions({ backdropClass: 'app-dialog-backdrop' })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <brn-dialog [state]="open() ? 'open' : 'closed'" [disableClose]="busy()" [closeOnOutsidePointerEvents]="closeOutside()"
      [autoFocus]="focusTarget()" (stateChanged)="$event === 'closed' && open() && dismissed.emit()">
      <div *brnDialogContent class="app-dialog" [class]="width()" [attr.data-testid]="testId()">
        <div class="flex flex-col gap-2">
          <h2 brnDialogTitle class="font-display tracking-tight text-base leading-none font-medium dark:text-white">{{ title() }}</h2>
          <p brnDialogDescription class="text-sm text-muted-foreground dark:text-[#a0a0a0]">{{ description() }}</p>
        </div>
        <ng-content />
        <button type="button" brnDialogClose aria-label="Fechar" [disabled]="busy()"
          class="absolute top-2 right-2 flex size-8 items-center justify-center rounded-md hover:bg-accent disabled:opacity-60">
          <ng-icon name="lucideX" size="16" />
        </button>
      </div>
    </brn-dialog>
  `,
})
export class Dialog {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly width = input('sm:max-w-[440px]');
  readonly closeOutside = input(true);
  readonly busy = input(false);
  readonly focusTarget = input('first-tabbable');
  readonly testId = input<string>();
  readonly dismissed = output<void>();
}
