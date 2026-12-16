import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownLeft, lucideArrowUpRight, lucideChevronRight, lucideTag } from '@ng-icons/lucide';
import { Launches, LaunchKind } from '../core/launches';
import { currentPeriod, periodFromQuery } from '../core/period';
import { Dialog } from '../ui/dialog';

@Component({
  selector: 'app-quick-actions',
  imports: [Dialog, NgIcon],
  providers: [provideIcons({ lucideArrowDownLeft, lucideArrowUpRight, lucideChevronRight, lucideTag })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog [open]="launches.sheet()" [sheet]="true" (dismissed)="launches.sheet.set(false)"
      title="Novo lançamento" description="O que você deseja adicionar?">
      <div class="divide-y divide-border">
        @for (item of options; track item.kind) {
          <button type="button" class="app-row w-full rounded-xl py-2 text-left hover:bg-surface-secondary" (click)="select(item.kind)">
            <span class="app-category-icon" [attr.data-tone]="item.kind"><ng-icon [name]="item.icon" size="19" /></span>
            <span class="min-w-0 flex-1"><span class="block font-semibold">{{ item.label }}</span>
              <span class="block text-xs text-muted-foreground">{{ item.description }}</span>
            </span>
            <ng-icon name="lucideChevronRight" size="16" class="text-muted-foreground" />
          </button>
        }
      </div>
      <button type="button" class="app-cancel w-full" (click)="launches.sheet.set(false)">Cancelar</button>
    </app-dialog>
  `,
})
export class QuickActions {
  protected readonly launches = inject(Launches);
  private readonly router = inject(Router);
  protected readonly options = [
    { kind: 'income', icon: 'lucideArrowDownLeft', label: 'Nova entrada', description: 'Registrar uma receita.' },
    { kind: 'expense', icon: 'lucideArrowUpRight', label: 'Nova saída', description: 'Registrar uma despesa.' },
    { kind: 'category', icon: 'lucideTag', label: 'Nova categoria', description: 'Organizar suas entradas e saídas.' },
  ] as const;

  protected select(kind: LaunchKind) {
    const url = this.router.parseUrl(this.router.url);
    if (kind === 'category') {
      const type = this.router.url.startsWith('/categories') ? this.launches.categoryType() : 'EXPENSE';
      this.launches.open({ kind, type });
      return;
    }

    const invoice = this.router.url.split('?')[0] === '/dashboard';
    const period = invoice ? periodFromQuery(url.queryParamMap) ?? this.launches.invoicePeriod() ?? currentPeriod() : currentPeriod();
    this.launches.open({ kind, period, flexible: !invoice });
  }
}
