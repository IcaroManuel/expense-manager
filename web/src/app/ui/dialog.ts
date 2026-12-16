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
      <div *brnDialogContent class="app-dialog" [class]="width()" [class.app-sheet]="sheet()" [attr.data-testid]="testId()">
        @if (sheet()) {
          <div class="mx-auto flex h-5 w-20 touch-none justify-center" aria-hidden="true"
            (pointerdown)="startDrag($event)" (pointerup)="finishDrag($event)" (pointercancel)="dragStart = null">
            <span class="h-1 w-10 rounded-full bg-muted-foreground/60"></span>
          </div>
        }
        <div class="space-y-2 pr-9">
          <h2 brnDialogTitle>{{ title() }}</h2>
          <p brnDialogDescription class="text-muted-foreground">{{ description() }}</p>
        </div>
        <ng-content />
        <button type="button" brnDialogClose aria-label="Fechar" [disabled]="busy()" class="app-icon-btn absolute top-2 right-2">
          <ng-icon name="lucideX" size="18" />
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
  readonly sheet = input(false);
  readonly testId = input<string>();
  readonly dismissed = output<void>();
  protected dragStart: number | null = null;

  protected startDrag(event: PointerEvent) {
    if (!event.isPrimary) return;
    this.dragStart = event.clientY;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected finishDrag(event: PointerEvent) {
    if (this.dragStart !== null && event.clientY - this.dragStart > 60 && !this.busy()) this.dismissed.emit();
    this.dragStart = null;
  }
}
