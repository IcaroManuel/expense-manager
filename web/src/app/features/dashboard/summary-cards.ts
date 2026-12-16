import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownRight, lucideArrowUpRight, lucideMinus, lucidePercent, lucideTrendingDown, lucideTrendingUp, lucideWallet } from '@ng-icons/lucide';
import { Summary } from '../../core/finance';
import { formatBRL, percent } from '../../core/money';

export const accents = {
  green: 'bg-[#EDF2ED] text-[#4A6B4A] dark:bg-[#1a3a1e] dark:text-[#5a8c5e]',
  red: 'bg-[#F9EBEA] text-[#B34A3E] dark:bg-[#3a1f1c] dark:text-[#ff8a80]',
  amber: 'bg-[#FDF6EA] text-[#C68B35] dark:bg-[#3a2f1a] dark:text-[#d9a043]',
};

function trend(current: bigint, previous: bigint | undefined, higherIsBetter = true) {
  if (!previous || !current) return null;
  const change = percent(current - previous, previous < 0n ? -previous : previous);
  if (Math.abs(change) < 0.5) return { color: '#9A9892', icon: 'lucideMinus', label: 'Estável' };
  const increased = change > 0;
  return {
    color: higherIsBetter === increased ? '#5a8c5e' : '#d46560',
    icon: increased ? 'lucideTrendingUp' : 'lucideTrendingDown',
    label: (increased ? '+' : '') + change.toFixed(1) + '% vs. mês ant.',
  };
}

@Component({
  selector: 'app-summary-cards',
  imports: [NgIcon],
  providers: [provideIcons({ lucideArrowDownRight, lucideArrowUpRight, lucideMinus, lucidePercent, lucideTrendingDown, lucideTrendingUp, lucideWallet })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-2 gap-3 sm:gap-4 mt-4 sm:mt-6">
      @for (card of cards(); track card.id) {
        <div [attr.data-testid]="card.id" class="relative bg-white dark:bg-[#1a1a1a] border border-[#EAE7E1] dark:border-[#333] rounded-2xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm dark:hover:shadow-xl overflow-hidden">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="text-xs uppercase tracking-wider text-[#6B6A65] dark:text-[#a0a0a0] font-medium">{{ card.label }}</div>
              <div class="mt-2 font-display text-lg sm:text-2xl font-semibold tracking-tight leading-tight break-all dark:text-white">{{ card.value }}</div>
              @if (card.sub) { <div class="mt-1 text-xs text-[#6B6A65] dark:text-[#707070] leading-snug break-words">{{ card.sub }}</div> }
              @if (card.trend; as delta) {
                <span class="inline-flex items-center gap-1 text-xs font-semibold mt-1.5" [style.color]="delta.color">
                  <ng-icon [name]="delta.icon" size="13" />{{ delta.label }}
                </span>
              }
            </div>
            <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 dark:opacity-90" [class]="card.accent"><ng-icon [name]="card.icon" size="17" /></div>
          </div>
        </div>
      }
    </div>
  `,
})
export class SummaryCards {
  readonly summary = input<Summary | null>(null);
  readonly previous = input<Summary | null>(null);
  protected readonly cards = computed(() => {
    const summary = this.summary();
    const previous = this.previous();
    const positive = (summary?.balance ?? 0n) >= 0n;
    return [
      { id: 'summary-income', label: 'Total de entradas', value: formatBRL(summary?.totalIncome), icon: 'lucideArrowUpRight', accent: accents.green,
        sub: '', trend: trend(summary?.totalIncome ?? 0n, previous?.totalIncome) },
      { id: 'summary-expense', label: 'Total de saídas', value: formatBRL(summary?.totalExpenses), icon: 'lucideArrowDownRight', accent: accents.red,
        sub: formatBRL(summary?.totalPaid) + ' pagas · ' + formatBRL(summary?.totalPending) + ' pend.', trend: trend(summary?.totalExpenses ?? 0n, previous?.totalExpenses, false) },
      { id: 'summary-balance', label: 'Saldo do mês', value: formatBRL(summary?.balance), icon: 'lucideWallet', accent: positive ? accents.green : accents.red,
        sub: positive ? 'Sobra positiva' : 'Atenção: déficit', trend: trend(summary?.balance ?? 0n, previous?.balance) },
      { id: 'summary-committed', label: '% comprometido', value: (summary?.committedPercentage ?? 0).toFixed(1) + '%', icon: 'lucidePercent', accent: accents.amber,
        sub: 'da sua renda do mês', trend: null },
    ];
  });
}
