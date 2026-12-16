import { centsFromDecimal, centsFromInput, decimalFromCents, formatBRL, sumCents, wireValue } from './money';

describe('dinheiro em centavos', () => {
  it('soma valores sem erro de ponto flutuante', () => {
    expect(sumCents([centsFromDecimal(0.1), centsFromDecimal('0.20')])).toBe(30n);
    expect(decimalFromCents(30n)).toBe('0.30');
  });

  it('aplica o arredondamento decimal e preserva o sinal', () => {
    expect(centsFromDecimal('1.005')).toBe(101n);
    expect(centsFromDecimal('-1.005')).toBe(-101n);
    expect(formatBRL(-101n).replace(/\s/g, ' ')).toBe('-R$ 1,01');
  });

  it('converte entrada brasileira para o contrato existente da API', () => {
    expect(centsFromInput('1.234,56')).toBe(123456n);
    expect(wireValue(123456n)).toBe(1234.56);
    expect(centsFromInput('')).toBe(0n);
  });
});
