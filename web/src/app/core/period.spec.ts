import { inputDate, shiftPeriod } from './period';

describe('períodos do painel', () => {
  it('atravessa os limites do ano nos dois sentidos', () => {
    expect(shiftPeriod({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftPeriod({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it('mantém a data civil recebida da API', () => {
    expect(inputDate('2024-02-29T00:00:00.000Z')).toBe('2024-02-29');
    expect(inputDate('2025-02-29')).toBe('');
  });
});
