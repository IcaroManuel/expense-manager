import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideWallet } from '@ng-icons/lucide';
import { Summary } from '../../core/finance';
import { Money } from '../../ui/design';

@Component({
  selector: 'app-balance-card',
  host: { class: 'block' },
  imports: [Money, NgIcon],
  providers: [provideIcons({ lucideWallet })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="app-balance-panel space-y-4 rounded-[20px] p-4 sm:p-6">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-medium">Saldo previsto · {{ month() }}</p>
        <ng-icon name="lucideWallet" size="18" aria-hidden="true" />
      </div>
      <div class="space-y-1">
        <app-money class="app-money-hero block" [value]="summary().balance" />
        <p class="text-xs">Entradas menos saídas do mês</p>
      </div>
      <div class="grid grid-cols-2 gap-3 border-t border-current/25 pt-3">
        <div class="min-w-0"><p class="text-xs">Entradas</p><app-money class="block font-semibold" [value]="summary().totalIncome" /></div>
        <div class="min-w-0"><p class="text-xs">Saídas</p><app-money class="block font-semibold" [value]="summary().totalExpenses" /></div>
      </div>
    </article>
  `,
})
export class BalanceCard {
  readonly summary = input.required<Summary>();
  readonly month = input.required<string>();
}
