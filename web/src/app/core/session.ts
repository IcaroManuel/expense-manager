import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Backend, tokenStorage } from './backend';

export interface User {
  id?: string | number;
  name?: string;
  email?: string;
  picture?: string;
  token?: string;
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly backend = inject(Backend);
  private readonly router = inject(Router);
  private readonly currentUser = signal<User | null>(null);
  private revision = 0;
  private readonly pendingRestorations = signal(0);
  readonly restoring = computed(() => this.pendingRestorations() !== 0);

  readonly user = this.currentUser.asReadonly();

  async restore() {
    const revision = this.revision;
    this.pendingRestorations.update(count => count + 1);
    try {
      const user = await firstValueFrom(this.backend.get<User>('/auth/me'));
      if (revision === this.revision) this.currentUser.set(user);
    } catch {
      if (revision === this.revision) this.currentUser.set(null);
    } finally {
      this.pendingRestorations.update(count => count - 1);
    }
    return this.currentUser();
  }

  async authenticate(mode: 'login' | 'register', email: string, password: string, name: string) {
    const payload = mode === 'login' ? { email, password } : { email, password, name };
    const user = await this.backend.post<User>('/auth/' + mode, payload);
    tokenStorage.set(user.token ?? null);
    this.setUser(user);
  }

  async completeFirstAccess(token: string, password: string) {
    const user = await this.backend.post<User>('/auth/set-initial-password', { token, password });
    tokenStorage.set(user.token ?? null);
    this.setUser(user);
  }

  async logout() {
    try {
      await this.backend.post('/auth/logout');
    } finally {
      tokenStorage.set(null);
      this.setUser(null);
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    }
  }

  private setUser(user: User | null) {
    this.revision++;
    this.currentUser.set(user);
  }
}

export const signedIn: CanActivateFn = async () => {
  const session = inject(Session);
  const router = inject(Router);
  return Boolean(await session.restore()) || router.createUrlTree(['/login']);
};
