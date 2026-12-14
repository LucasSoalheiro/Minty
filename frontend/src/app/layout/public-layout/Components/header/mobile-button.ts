import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DrawerModule } from 'primeng/drawer';
import { Bars } from '@primeicons/angular/bars';
import { ChevronRight } from '@primeicons/angular/chevron-right';
import HeaderData from './data.json';

// header links
const LINKS = HeaderData;

@Component({
  template: `
    <p-drawer
      [visible]="visibleTop()"
      (visibleChange)="visibleTop.set($event)"
      position="top"
      styleClass="w-full! h-auto! rounded-b-3xl!"
    >
      <ng-template #header>
        <img src="/img/minty-logo.png" alt="Minty" class="h-10" />
      </ng-template>

      <div class="flex flex-col gap-4 pb-2">
        <nav class="overflow-hidden rounded-2xl bg-surface-100">
          <ul class="m-0 list-none p-0">
            @for (link of links; track link.name; let first = $first) {
              <li>
                <a
                  [href]="link.href"
                  (click)="handleLinkClick($event, link.href)"
                  class="flex h-12 items-center justify-between px-4 text-base text-surface-900 transition-colors active:bg-surface-200"
                  [class.border-t]="!first"
                  [class.border-surface-200]="!first"
                >
                  <span>{{ link.name }}</span>
                  <svg data-p-icon="chevron-right" size="14" class="text-surface-400"></svg>
                </a>
              </li>
            }
          </ul>
        </nav>

        <a
          routerLink="/login"
          (click)="visibleTop.set(false)"
          class="flex h-12 items-center justify-center rounded-2xl bg-primary-600 font-semibold text-white transition-transform active:scale-[0.98]"
        >
          Sign In
        </a>
      </div>
    </p-drawer>

    <button
      type="button"
      class="grid h-9 w-9 place-items-center rounded-full text-surface-700 transition hover:bg-surface-100 active:scale-90"
      aria-label="Open menu"
      (click)="visibleTop.set(true)"
    >
      <svg data-p-icon="bars" size="20"></svg>
    </button>
  `,
  imports: [DrawerModule, Bars, ChevronRight, RouterLink],
  selector: 'mobile-menu',
})
export class MobileButton {
  readonly visibleTop = signal(false);
  readonly links = LINKS;

  handleLinkClick(event: MouseEvent, href: string) {
    event.preventDefault();
    this.visibleTop.set(false);

    setTimeout(() => {
      window.location.href = href;
    }, 150);
  }
}
