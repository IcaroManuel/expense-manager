import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChartPie, lucideHouse, lucideLayoutGrid, lucidePlus, lucideTags } from '@ng-icons/lucide';
import { ProfileLink } from '../ui/profile-link';

@Component({
  selector: 'app-bottom-navigation',
  imports: [RouterLink, NgIcon, ProfileLink],
  providers: [provideIcons({ lucideHouse, lucideTags, lucidePlus, lucideChartPie, lucideLayoutGrid })],
  template: `
    <nav class="app-navigation" aria-label="Navegação principal">
      <a class="app-brand app-nav-brand" routerLink="/inicio">dividão<span>.</span></a>
      <div class="app-nav-links">
        @for (item of links; track item.label) {
          @if (item.href) {
            @let active = item.href === path() || item.href === '/inicio' && path() === '/dashboard';
            <a class="app-nav-link" [class.active]="active" [routerLink]="item.href"
              [attr.data-testid]="item.id" [attr.aria-current]="active ? 'page' : null">
              <ng-icon [name]="item.icon" size="20" /> <span>{{ item.label }}</span>
            </a>
          } @else {
            <button type="button" class="app-nav-add" aria-label="Adicionar" (click)="add.emit()">
              <ng-icon name="lucidePlus" size="22" /><span class="hidden lg:inline font-semibold">Adicionar</span>
            </button>
          }
        }
      </div>
      <div class="app-nav-footer">
        <app-profile-link [showLabel]="true" />
      </div>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomNavigation {
  readonly path = input.required<string>();
  readonly add = output<void>();
  protected readonly links = [
    { href: '/inicio', id: 'nav-link-dashboard', label: 'Início', icon: 'lucideHouse' },
    { href: '/categories', id: 'nav-link-categories', label: 'Categorias', icon: 'lucideTags' },
    { href: '', id: '', label: 'Adicionar', icon: 'lucidePlus' },
    { href: '/analytics', id: 'nav-link-analytics', label: 'Análises', icon: 'lucideChartPie' },
    { href: '/mais', id: 'nav-link-more', label: 'Mais', icon: 'lucideLayoutGrid' },
  ];
}
