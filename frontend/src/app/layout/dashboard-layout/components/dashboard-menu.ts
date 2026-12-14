import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { filter, map } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  exact?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Main',
    items: [
      { label: 'Overview', icon: 'th-large', route: '/dashboard', exact: true },
      { label: 'Accounts', icon: 'wallet', route: '/dashboard/accounts' },
      { label: 'Transfer', icon: 'send', route: '/dashboard/transfer' },
      { label: 'Categories', icon: 'tags', route: '/dashboard/categories' },
    ],
  },
  {
    label: 'Organization',
    items: [{ label: 'Archived', icon: 'inbox', route: '/dashboard/archived' }],
  },
  {
    label: 'Account',
    items: [{ label: 'Profile', icon: 'user', route: '/dashboard/profile' }],
  },
];

/** Bottom tab bar on mobile (iOS pattern); the rest lives under "More". */
const TAB_ITEMS: NavItem[] = NAV_GROUPS[0].items;
const MORE_ITEMS: NavItem[] = [...NAV_GROUPS[1].items, ...NAV_GROUPS[2].items];

@Component({
  selector: 'app-dashboard-menu',
  imports: [RouterLink, RouterLinkActive, PIcon],
  templateUrl: './dashboard-menu.html',
  styleUrl: './dashboard-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'moreOpen.set(false)' },
})
export class DashboardMenu {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);

  protected readonly navGroups = NAV_GROUPS;
  protected readonly tabItems = TAB_ITEMS;
  protected readonly moreItems = MORE_ITEMS;
  protected readonly moreOpen = signal(false);

  protected readonly user = this.auth.user;
  protected readonly initials = computed(() => {
    const name = this.user()?.name ?? '';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'M';
  });

  /** Title of the current page, taken from the route's `title` ("Accounts · Minty" → "Accounts"). */
  protected readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.currentTitle()),
    ),
    { initialValue: this.currentTitle() },
  );

  /** "More" is highlighted when the active page lives inside it. */
  protected readonly moreActive = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.isMoreRoute()),
    ),
    { initialValue: this.isMoreRoute() },
  );

  constructor() {
    // Lock page scroll while the sheet is open
    effect(() => {
      this.document.body.style.overflow = this.moreOpen() ? 'hidden' : '';
    });
  }

  private currentTitle(): string {
    let route = this.route.snapshot;
    while (route.firstChild) route = route.firstChild;
    const title = route.routeConfig?.title;
    return typeof title === 'string' ? title.replace(/\s*·\s*Minty$/, '') : 'Overview';
  }

  private isMoreRoute(): boolean {
    return MORE_ITEMS.some((item) => this.router.url.startsWith(item.route));
  }
}
