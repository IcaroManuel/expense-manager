import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendarDays, lucideChevronRight, lucideLogOut, lucideMoon } from '@ng-icons/lucide';
import { version } from '../../../../package.json';
import { Session } from '../../core/session';
import { Theme } from '../../core/theme';
import { PageHeader, SectionHeader, SegmentedControl } from '../../ui/design';

@Component({
  selector: 'app-more',
  imports: [NgIcon, RouterLink, PageHeader, SectionHeader, SegmentedControl],
  providers: [provideIcons({ lucideCalendarDays, lucideChevronRight, lucideLogOut, lucideMoon })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header class="block mb-6" title="Mais" />
    <div class="space-y-6 max-w-2xl">
      @if (session.user(); as user) {
        <section class="app-panel app-row" aria-label="Minha conta">
          @if (user.picture) { <img class="size-11 shrink-0 rounded-full object-cover" [src]="user.picture" alt="" /> }
          @else { <span class="app-category-icon font-semibold" aria-hidden="true">{{ initials(user.name || user.email) }}</span> }
          <div class="min-w-0">
            <p class="font-semibold break-words">{{ user.name || 'Minha conta' }}</p>
            @if (user.email) { <p class="break-words text-xs text-muted-foreground">{{ user.email }}</p> }
          </div>
        </section>
      }
      <section class="space-y-3">
        <app-section-header title="Gerenciamento" />
        <a routerLink="/inicio" fragment="faturas" class="app-panel app-row hover:bg-surface-secondary">
          <span class="app-category-icon"><ng-icon name="lucideCalendarDays" size="19" /></span>
          <span class="flex-1 font-medium">Faturas</span><ng-icon name="lucideChevronRight" size="16" class="text-muted-foreground" />
        </a>
      </section>
      <section class="space-y-3">
        <app-section-header title="Preferências" />
        <div class="app-panel space-y-3">
          <div class="flex items-center gap-2 font-medium"><ng-icon name="lucideMoon" size="17" class="text-information" /> Aparência</div>
          <app-segmented-control label="Aparência" [options]="modes" [value]="theme.preference()" (selected)="theme.select($event)" />
        </div>
      </section>
      <button type="button" data-testid="logout-btn" class="app-panel app-row w-full text-expense hover:bg-expense-background" (click)="logout()">
        <ng-icon name="lucideLogOut" size="19" /> <span class="flex-1 text-left font-semibold">Sair da conta</span>
        <ng-icon name="lucideChevronRight" size="16" />
      </button>
      <p class="text-center text-xs text-muted-foreground">Dividão · {{ version }}</p>
    </div>
  `,
})
export class More {
  protected readonly version = version;
  protected readonly theme = inject(Theme);
  protected readonly session = inject(Session);
  protected readonly modes = [
    { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' }, { value: 'system', label: 'Sistema' },
  ] as const;

  protected initials(name = '') {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || 'D';
  }

  protected logout() {
    void this.session.logout().catch(() => undefined);
  }
}
