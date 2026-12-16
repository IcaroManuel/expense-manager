import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { errorMessage } from '../../core/backend';
import { Session } from '../../core/session';

@Component({
  selector: 'app-auth-callback',
  imports: [ReactiveFormsModule],
  templateUrl: './callback.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Callback {
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly token = new URLSearchParams(location.hash.slice(1)).get('token');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmation: ['', Validators.required],
  });
  protected readonly linkAvailable = Boolean(this.token);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    if (location.hash) history.replaceState(history.state, document.title, location.pathname + location.search);
  }

  protected async submit() {
    if (!this.token || this.busy()) return;
    const { password, confirmation } = this.form.getRawValue();
    if (this.form.invalid || new TextEncoder().encode(password).length > 72) {
      this.error.set('Informe uma senha com pelo menos 8 caracteres e até 72 bytes.');
      return;
    }
    if (password !== confirmation) {
      this.error.set('As senhas não coincidem.');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      await this.session.completeFirstAccess(this.token, password);
      await this.router.navigateByUrl('/inicio', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error, 'Não foi possível definir a senha.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected back() {
    return this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
