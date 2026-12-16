import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, sessionInterceptor, tokenStorage } from './backend';
import { Session } from './session';

describe('sessão', () => {
  beforeEach(() => {
    tokenStorage.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'https://api.test/api' },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    tokenStorage.set(null);
  });

  it('mantém o cookie e usa Bearer como fallback ao restaurar a sessão', async () => {
    const session = TestBed.inject(Session);
    const http = TestBed.inject(HttpTestingController);
    const login = session.authenticate('login', 'pessoa@example.com', 'senha123', '');
    const post = http.expectOne('https://api.test/api/auth/login');
    expect(post.request.withCredentials).toBe(true);
    expect(post.request.body).toEqual({ email: 'pessoa@example.com', password: 'senha123' });
    post.flush({ name: 'Pessoa', token: 'token-fixture' });
    await login;

    const restore = session.restore();
    const me = http.expectOne('https://api.test/api/auth/me');
    expect(me.request.headers.get('Authorization')).toBe('Bearer token-fixture');
    me.flush({ name: 'Pessoa' });
    expect(await restore).toEqual({ name: 'Pessoa' });
  });
});
