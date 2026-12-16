import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Finance } from '../../core/finance';
import { Categories } from './categories';

describe('tela de categorias', () => {
  it('agrupa entradas e saídas e preserva a mensagem de estado vazio', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: Finance, useValue: { categories: () => of([{ id: '1', name: 'Salário', type: 'INCOME' }]) } }],
    });
    const fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('Nenhuma categoria de saída criada.');
    const incomeTab = Array.from(root.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Entradas');
    incomeTab?.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Salário');
    expect(root.textContent).not.toContain('Nenhuma categoria de entrada criada.');
  });
});
