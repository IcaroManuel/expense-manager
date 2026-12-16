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
      <div role="status" class="fixed inset-0 z-50 flex items-center justify-center bg-[#F9F8F6] dark:bg-[#0f0f0f]">Carregando...</div>
    }
    @if (update.ready()) {
      <div role="status" class="fixed bottom-6 left-6 z-[1200] flex flex-wrap items-center gap-3 rounded-xl border border-[#EAE7E1] bg-white px-4 py-3 text-sm shadow-md dark:border-[#333] dark:bg-[#1a1a1a] dark:text-white">
        Nova versão disponível.
        <button type="button" class="app-save-income" (click)="update.reload()">Atualizar</button>
      </div>
    }
    <div aria-live="polite" class="fixed bottom-6 right-6 z-[1200] flex w-[min(356px,calc(100vw-3rem))] flex-col gap-2">
      @for (item of notifications.items(); track item.id) {
        <div class="rounded-lg border border-[#EAE7E1] bg-white p-4 text-sm text-[#1C1C19] shadow-lg dark:border-[#333] dark:bg-[#1a1a1a] dark:text-white">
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
