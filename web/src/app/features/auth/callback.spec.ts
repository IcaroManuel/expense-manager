import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Session } from '../../core/session';
import { Callback } from './callback';

describe('primeiro acesso', () => {
  afterEach(() => history.replaceState({}, '', '/'));

  it('apresenta instrução para links antigos ou incompletos', async () => {
    history.replaceState({}, '', '/auth-callback#session_id=fixture');
    const completeFirstAccess = vi.fn();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Session, useValue: { completeFirstAccess } }] });
    const fixture = TestBed.createComponent(Callback);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Solicite um novo link');
    expect(completeFirstAccess).not.toHaveBeenCalled();
    expect(location.hash).toBe('');
  });

  it('envia o token e a senha confirmada antes de encaminhar ao início', async () => {
    history.replaceState({}, '', '/auth-callback#token=link-de-teste');
    const completeFirstAccess = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Session, useValue: { completeFirstAccess } }] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Callback);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    for (const input of root.querySelectorAll('input')) {
      input.value = 'senha-confirmada';
      input.dispatchEvent(new Event('input'));
    }
    root.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(completeFirstAccess).toHaveBeenCalledWith('link-de-teste', 'senha-confirmada');
    expect(navigate).toHaveBeenCalledWith('/inicio', { replaceUrl: true });
    expect(location.hash).toBe('');
  });
});
