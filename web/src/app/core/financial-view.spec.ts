import { describe, expect, it } from 'vitest';
import { Summary } from './finance';
import { balanceChange, categoryBreakdown, hasMovements } from './financial-view';

const emptyMonth: Summary = {
  year: 2026, month: 1, totalIncome: 0n, totalExpenses: 0n, balance: 0n,
  totalPaid: 0n, totalPending: 0n, committedPercentage: 0, expensesByCategory: [], incomeByCategory: [],
};

describe('indicadores das faturas', () => {
  it('não compara períodos sem saldo anterior e calcula a variação de um saldo negativo', () => {
    expect(balanceChange(100n, undefined)).toBeNull();
    expect(balanceChange(100n, 0n)).toBeNull();
    expect(balanceChange(-50n, -100n)).toBe(50);
    expect(balanceChange(-150n, -100n)).toBe(-50);
    expect(balanceChange(-100n, 100n)).toBe(-200);
  });

  it('ignora meses vazios fornecidos pelo resumo anual', () => {
    expect(hasMovements(emptyMonth)).toBe(false);
    expect(hasMovements({ ...emptyMonth, totalIncome: 1n })).toBe(true);
  });

  it('consolida categorias em centavos, ordena pelo total e agrupa as menores', () => {
    const first = { ...emptyMonth, expensesByCategory: [
      { categoryId: 'food', categoryName: 'Alimentação', value: 10n },
      { categoryId: 'rent', categoryName: 'Moradia', value: 55n },
      { categoryId: 'transport', categoryName: 'Transporte', value: 20n },
    ] };
    const second = { ...emptyMonth, month: 2, expensesByCategory: [
      { categoryId: 'food', categoryName: 'Alimentação', value: 21n },
    ] };
    expect(categoryBreakdown([first, second], 'expensesByCategory', 2)).toEqual([
      { categoryId: 'rent', categoryName: 'Moradia', value: 55n },
      { categoryId: '', categoryName: 'Outros (agrupados)', value: 51n },
    ]);
    expect(first.expensesByCategory[0].value).toBe(10n);
  });
});
