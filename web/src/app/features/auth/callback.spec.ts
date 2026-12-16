import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Session } from '../../core/session';
import { Callback } from './callback';

describe('retorno de autenticação', () => {
  it('volta ao login quando falta session_id', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Session, useValue: { exchange: vi.fn() } }],
    });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Callback);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith('/login', { replaceUrl: true });
  });
});
