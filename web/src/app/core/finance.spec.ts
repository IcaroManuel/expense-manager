import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './backend';
import { Finance } from './finance';

describe('contrato financeiro', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: API_URL, useValue: 'https://api.test/api' },
    ],
  }));

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('normaliza os valores da API antes de entregar ao painel', async () => {
    const finance = TestBed.inject(Finance);
    const http = TestBed.inject(HttpTestingController);
    const result = firstValueFrom(finance.summary({ year: 2026, month: 3 }));
    http.expectOne('https://api.test/api/summary?year=2026&month=3').flush({
      totalExpenses: '24.89', totalIncome: 0.1, balance: '-24.79',
      totalPaid: 3.01, totalPending: '21.88',
      expensesByCategory: [{ categoryId: 'a', categoryName: 'Casa', value: '24.89' }],
    });
    expect(await result).toMatchObject({
      totalExpenses: 2489n, totalIncome: 10n, balance: -2479n, totalPaid: 301n, totalPending: 2188n,
      expensesByCategory: [{ value: 2489n }],
    });
  });

  it('envia o escopo de recorrência e o período da tela', async () => {
    const result = TestBed.inject(Finance).removeExpense('id', { year: 2026, month: 12 }, 'all');
    const request = TestBed.inject(HttpTestingController).expectOne('https://api.test/api/expenses/id?year=2026&month=12&scope=all');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    await result;
  });
});
