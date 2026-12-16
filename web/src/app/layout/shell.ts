import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideLogOut, lucideMoon, lucideSun, lucideWallet } from '@ng-icons/lucide';
import { filter, map } from 'rxjs';
import { Session } from '../core/session';
import { Theme } from '../core/theme';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, CdkMenu, CdkMenuItem, CdkMenuTrigger, NgIcon],
  providers: [provideIcons({ lucideChevronDown, lucideLogOut, lucideMoon, lucideSun, lucideWallet })],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly router = inject(Router);
  protected readonly session = inject(Session);
  protected readonly theme = inject(Theme);
  protected readonly links = [
    { href: '/dashboard', label: 'Painel mensal', id: 'nav-link-dashboard' },
    { href: '/categories', label: 'Categorias', id: 'nav-link-categories' },
    { href: '/analytics', label: 'Análise', id: 'nav-link-analytics' },
  ];
  protected readonly path = toSignal(this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    map(event => event.urlAfterRedirects.split(/[?#]/)[0]),
  ), { initialValue: this.router.url.split(/[?#]/)[0] });
  protected readonly title = computed(() => this.links.find(link => link.href === this.path())?.label ?? 'Painel mensal');

  protected logout() {
    void this.session.logout().catch(() => undefined);
  }
}
