import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Finance } from '../../core/finance';
import { Analytics } from './analytics';

describe('tela de análises', () => {
  it('mantém o estado vazio de um período sem movimentações', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: Finance, useValue: { annual: () => of({ months: [] }) } }],
    });
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('Análises');
    expect(root.textContent).toContain('Nenhuma movimentação encontrada');
  });
});
