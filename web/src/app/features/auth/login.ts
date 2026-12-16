import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogIn, lucideUserPlus, lucideWallet } from '@ng-icons/lucide';
import { errorMessage } from '../../core/backend';
import { Session } from '../../core/session';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, NgIcon],
  providers: [provideIcons({ lucideLogIn, lucideUserPlus, lucideWallet })],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  protected readonly modes = ['login', 'register'] as const;
  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    name: [''],
    password: ['', Validators.required],
    confirmPassword: [''],
  });

  protected selectMode(mode: 'login' | 'register') {
    const { password, confirmPassword } = this.form.controls;
    this.mode.set(mode);
    this.error.set(null);
    password.reset();
    confirmPassword.reset();
  }

  protected async submit() {
    if (this.loading() || this.form.invalid) return;
    this.error.set(null);
    const { email, name, password, confirmPassword } = this.form.getRawValue();
    const mode = this.mode();
    if (mode === 'register') {
      if (!name || !confirmPassword) return;
      if (password !== confirmPassword) {
        this.error.set('As senhas não coincidem.');
        return;
      }
      if (password.length < 8) {
        this.error.set('A senha deve ter pelo menos 8 caracteres.');
        return;
      }
    }

    this.loading.set(true);
    try {
      await this.session.authenticate(mode, email.trim(), password, name.trim());
      await this.router.navigateByUrl('/dashboard', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error, 'Erro ao autenticar. Verifique seus dados.'));
    } finally {
      this.loading.set(false);
    }
  }
}
