import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppUpdate } from './core/app-update';
import { Notifications } from './core/notifications';
import { Session } from './core/session';
import { Theme } from './core/theme';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    @if (restoring()) {
      <div role="status" class="fixed inset-0 z-50 flex items-center justify-center bg-background">Carregando...</div>
    }
    @if (update.ready()) {
      <div role="status" class="app-toast-position fixed left-4 z-[1200] flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-sm">
        Nova versão disponível.
        <button type="button" class="app-save-income" (click)="update.reload()">Atualizar</button>
      </div>
    }
    <div aria-live="polite" class="app-toast-position pointer-events-none fixed right-4 z-[1200] flex w-[min(356px,calc(100vw-2rem))] flex-col gap-2">
      @for (item of notifications.items(); track item.id) {
        <div class="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <span aria-hidden="true" class="mr-2">{{ item.kind === 'success' ? '✓' : '!' }}</span>{{ item.text }}
        </div>
      }
    </div>
  `,
})
export class App {
  protected readonly restoring = inject(Session).restoring;
  protected readonly update = inject(AppUpdate);
  protected readonly notifications = inject(Notifications);
  constructor() {
    inject(Theme);
  }
}
