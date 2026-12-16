import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { BACKEND_URL } from '../backend-url.generated';

export const API_URL = new InjectionToken('API URL', { factory: () => BACKEND_URL + '/api' });
const TOKEN_KEY = 'session_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set(token: string | null) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  },
};

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(inject(API_URL) + '/')) return next(request);

  const router = inject(Router);
  const token = tokenStorage.get();
  return next(request.clone({
    withCredentials: true,
    setHeaders: token ? { Authorization: 'Bearer ' + token } : {},
  })).pipe(catchError((error: HttpErrorResponse) => {
    if (error.status === 401 && tokenStorage.get() === token) {
      tokenStorage.set(null);
      if (location.pathname !== '/login' && !location.hash.includes('session_id=')) {
        void router.navigateByUrl('/login', { replaceUrl: true });
      }
    }
    return throwError(() => error);
  }));
};

export function errorMessage(error: unknown, fallback: string, field = 'message'): string {
  const message: unknown = error instanceof HttpErrorResponse ? error.error?.[field] : undefined;
  if (Array.isArray(message)) return message.join(', ');
  return typeof message === 'string' && message ? message : fallback;
}

@Injectable({ providedIn: 'root' })
export class Backend {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  get<T>(path: string, params?: Record<string, string | number>) {
    return this.http.get<T>(this.base + path, { params });
  }

  post<T>(path: string, payload: object = {}) {
    return firstValueFrom(this.http.post<T>(this.base + path, payload));
  }

  patch<T>(path: string, payload: object, params?: Record<string, string | number>) {
    return firstValueFrom(this.http.patch<T>(this.base + path, payload, { params }));
  }

  delete(path: string, params?: Record<string, string | number>) {
    return firstValueFrom(this.http.delete(this.base + path, { params }));
  }
}
