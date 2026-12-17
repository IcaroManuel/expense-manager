import { cents, reais } from '../money';

export interface MonetaryEntry {
  value: number;
  categoryId: string;
  status?: string;
}

export class SumValueStrategy {
  calculate(items: readonly MonetaryEntry[]) {
    return items.reduce((total, item) => total + cents(item.value), 0n);
  }
}

export class FilteredSumStrategy {
  constructor(private readonly status: string) {}

  calculate(items: readonly MonetaryEntry[]) {
    return items.reduce(
      (total, item) =>
        item.status === this.status ? total + cents(item.value) : total,
      0n,
    );
  }
}

export class CommittedPercentageStrategy {
  calculate(totalIncome: bigint, totalExpenses: bigint) {
    if (totalIncome <= 0n) return 0;
    const scaled = totalExpenses * 10_000n;
    const rounded =
      scaled < 0n
        ? (scaled - totalIncome / 2n) / totalIncome
        : (scaled + totalIncome / 2n) / totalIncome;
    return reais(rounded);
  }
}

export class GroupByTypeStrategy {
  calculate(items: readonly MonetaryEntry[]) {
    // The former billing and expense type enums were removed with the category migration.
    return items.length
      ? [
          {
            type: 'OTHER',
            value: reais(new SumValueStrategy().calculate(items)),
          },
        ]
      : [];
  }
}

export interface CategoryInfo {
  id: string;
  name: string;
  color: string;
}

export class GroupByCategoryStrategy {
  calculate(
    items: readonly MonetaryEntry[],
    categories: readonly CategoryInfo[],
    sorted = false,
  ) {
    const byId = new Map(categories.map((category) => [category.id, category]));
    const buckets = new Map<string, bigint>();
    for (const item of items) {
      const prior = buckets.get(item.categoryId) ?? 0n;
      buckets.set(item.categoryId, prior + cents(item.value));
    }
    const grouped = Array.from(buckets, ([categoryId, value]) => {
      const category = byId.get(categoryId);
      return {
        categoryId,
        categoryName: category?.name ?? 'Outros',
        value,
        color: category?.color ?? '#3B82F6',
      };
    });
    if (sorted)
      grouped.sort((a, b) =>
        a.value === b.value ? 0 : a.value > b.value ? -1 : 1,
      );
    return grouped.map((item) => ({ ...item, value: reais(item.value) }));
  }
}
