import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/session';

@Component({
  selector: 'app-profile-link',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/mais" aria-label="Minha conta" [class]="showLabel()
      ? 'app-row rounded-xl px-3 py-2 font-medium hover:bg-surface-secondary'
      : 'app-icon-btn rounded-full bg-surface text-foreground'">
      <span class="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface font-semibold">
        @if (user()?.picture; as picture) { <img [src]="picture" alt="" class="size-11 rounded-full object-cover" /> }
        @else { <span aria-hidden="true">{{ initial() }}</span> }
      </span>
      @if (showLabel()) { <span>Minha conta</span> }
    </a>
  `,
})
export class ProfileLink {
  readonly showLabel = input(false);
  protected readonly user = inject(Session).user;
  protected readonly initial = computed(() =>
    (this.user()?.name || this.user()?.email || 'D').trim().charAt(0).toUpperCase(),
  );
}
