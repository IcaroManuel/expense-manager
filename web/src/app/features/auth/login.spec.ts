import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Session } from '../../core/session';
import { Login } from './login';

describe('login e cadastro', () => {
  it('conserva o e-mail e valida confirmação antes de enviar', async () => {
    const authenticate = vi.fn();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Session, useValue: { authenticate } }],
    });
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const fill = (id: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>('#' + id)!;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    fill('login-email', 'pessoa@example.com');
    root.querySelectorAll<HTMLButtonElement>('button')[1].click();
    await fixture.whenStable();
    expect(root.querySelector<HTMLInputElement>('#login-email')?.value).toBe('pessoa@example.com');

    fill('login-name', 'Pessoa');
    fill('login-password', 'senha123');
    fill('login-confirm-password', 'diferente');
    root.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(root.querySelector('[role=alert]')?.textContent).toContain('As senhas não coincidem.');
    expect(authenticate).not.toHaveBeenCalled();
  });
});
