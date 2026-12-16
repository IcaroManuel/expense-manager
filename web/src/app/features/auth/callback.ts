import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideWallet } from '@ng-icons/lucide';
import { errorMessage } from '../../core/backend';
import { Session } from '../../core/session';

@Component({
  selector: 'app-auth-callback',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCircleAlert, lucideWallet })],
  templateUrl: './callback.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Callback implements OnInit {
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  protected readonly error = signal<string | null>(null);

  async ngOnInit() {
    const sessionId = location.hash.match(/session_id=([^&]+)/)?.[1];
    if (!sessionId) return this.back();

    try {
      await this.session.exchange(sessionId);
      history.replaceState(history.state, document.title, location.pathname);
      await this.router.navigateByUrl('/dashboard', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error, 'Não foi possível autenticar. Verifique se este e-mail está autorizado.', 'detail'));
    }
  }

  protected back() {
    return this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
