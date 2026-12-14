import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { PIcon } from '@primeicons/angular/p-icon';
import { categories } from '../mock/mock-data';

@Component({
  imports: [PIcon],
  styleUrl: './dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Organization</p>
          <h2 class="large-title">Categories</h2>
          <p class="lead">Organize your incoming and outgoing transactions your way.</p>
        </div>
        <button type="button" class="btn btn--primary">
          <svg pIcon="plus" size="14" aria-hidden="true"></svg>
          New category
        </button>
      </header>

      <div class="segmented" role="tablist" aria-label="Filter categories">
        <button type="button" role="tab" class="segment" [class.is-active]="showActive()" [attr.aria-selected]="showActive()" (click)="showActive.set(true)">
          Active<small>{{ activeCount }}</small>
        </button>
        <button type="button" role="tab" class="segment" [class.is-active]="!showActive()" [attr.aria-selected]="!showActive()" (click)="showActive.set(false)">
          Inactive<small>{{ inactiveCount }}</small>
        </button>
      </div>

      <div class="card-grid">
        @for (category of visible(); track category.id) {
          <article class="card tile" [class.tile--inactive]="!category.active">
            <div class="tile__top">
              <span class="icon-tile" [class.icon-tile--neutral]="!category.active">
                <svg [pIcon]="category.icon" size="18" aria-hidden="true"></svg>
              </span>
              @if (category.active) {
                <button type="button" class="icon-btn" [attr.aria-label]="'Edit ' + category.name">
                  <svg pIcon="pencil" size="14" aria-hidden="true"></svg>
                </button>
              } @else {
                <span class="pill">Inactive</span>
              }
            </div>
            <h3 class="tile__title">{{ category.name }}</h3>
            <p class="tile__text">{{ category.description }}</p>
          </article>
        }
      </div>
    </div>
  `,
})
export class Categories {
  protected readonly showActive = signal(true);
  protected readonly activeCount = categories.filter((c) => c.active).length;
  protected readonly inactiveCount = categories.length - this.activeCount;
  protected readonly visible = computed(() => categories.filter((c) => c.active === this.showActive()));
}
