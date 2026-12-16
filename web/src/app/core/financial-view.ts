import { CategoryBucket, Summary } from './finance';
import { percent, sumCents } from './money';

export function hasMovements(summary: Summary) {
  return summary.totalIncome !== 0n || summary.totalExpenses !== 0n ||
    summary.incomeByCategory.length > 0 || summary.expensesByCategory.length > 0;
}

export function balanceChange(current: bigint, previous: bigint | undefined) {
  if (previous === undefined || previous === 0n) return null;
  return percent(current - previous, previous < 0n ? -previous : previous);
}

export function categoryBreakdown(months: readonly Summary[], group: 'expensesByCategory' | 'incomeByCategory', max = 7) {
  const buckets = new Map<string, CategoryBucket>();
  for (const month of months) {
    for (const item of month[group]) {
      const previous = buckets.get(item.categoryId);
      buckets.set(item.categoryId, { ...item, value: (previous?.value ?? 0n) + item.value });
    }
  }
  const sorted = [...buckets.values()].filter(item => item.value > 0n)
    .sort((a, b) => a.value === b.value ? 0 : a.value > b.value ? -1 : 1);
  if (sorted.length <= max) return sorted;
  return [...sorted.slice(0, max - 1), {
    categoryId: '', categoryName: 'Outros (agrupados)', value: sumCents(sorted.slice(max - 1).map(item => item.value)),
  }];
}
