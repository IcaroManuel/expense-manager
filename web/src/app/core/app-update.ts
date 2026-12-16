import { ApplicationRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { EMPTY, catchError, exhaustMap, filter, first, from, fromEvent, merge, switchMap, timer } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AppUpdate {
  private readonly updater = inject(SwUpdate);
  private readonly app = inject(ApplicationRef);
  readonly ready = signal(false);

  constructor() {
    if (!this.updater.isEnabled) return;

    this.updater.versionUpdates.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event.type === 'VERSION_READY') this.ready.set(true);
    });

    this.app.isStable.pipe(
      first(stable => stable),
      switchMap(() => merge(timer(60_000, 6 * 60 * 60 * 1000), fromEvent(window, 'focus'))),
      filter(() => navigator.onLine),
      exhaustMap(() => from(this.updater.checkForUpdate()).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe();
  }

  reload() {
    location.reload();
  }
}
