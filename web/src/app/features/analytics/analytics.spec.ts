import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Finance } from '../../core/finance';
import { Analytics } from './analytics';

describe('tela de análise anual', () => {
  it('mantém o estado vazio de um ano sem saídas', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: Finance, useValue: { annual: () => of({ months: [{ totalExpenses: 0n }] }) } }],
    });
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('Visão anual');
    expect(root.textContent).toContain('Nenhum dado encontrado');
  });
});
