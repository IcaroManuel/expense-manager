import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Launches } from '../core/launches';
import { PageContainer } from '../ui/design';
import { BottomNavigation } from './bottom-navigation';
import { QuickActions } from './quick-actions';
import { LaunchForms } from '../features/launch/launch-forms';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, PageContainer, BottomNavigation, QuickActions, LaunchForms],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly router = inject(Router);
  protected readonly launches = inject(Launches);
  protected readonly path = toSignal(this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    map(event => event.urlAfterRedirects.split(/[?#]/)[0]),
  ), { initialValue: this.router.url.split(/[?#]/)[0] });
}
