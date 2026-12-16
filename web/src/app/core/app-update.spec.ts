import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { AppUpdate } from './app-update';

describe('atualização do PWA', () => {
  it('só sinaliza quando o service worker tem a nova versão pronta', () => {
    const versionUpdates = new Subject<VersionEvent>();
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: { isEnabled: true, versionUpdates, checkForUpdate: vi.fn().mockResolvedValue(false) } }],
    });
    const update = TestBed.inject(AppUpdate);
    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'new' } });
    expect(update.ready()).toBe(false);
    versionUpdates.next({ type: 'VERSION_READY', currentVersion: { hash: 'old' }, latestVersion: { hash: 'new' } });
    expect(update.ready()).toBe(true);
  });
});
