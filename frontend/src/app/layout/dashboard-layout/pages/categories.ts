import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PIcon } from '@primeicons/angular/p-icon';
import { ApiError, CategoryDto } from '../../../core/api/api';
import { FinanceService } from '../../../core/data/finance.service';
import { Sheet } from '../../../shared/ui/sheet';

@Component({
  imports: [PIcon, Sheet],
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
        <button type="button" class="btn btn--primary" (click)="openEditor(null)">
          <svg pIcon="plus" size="14" aria-hidden="true"></svg>
          New category
        </button>
      </header>

      @if (notice(); as message) {
        <p class="alert alert--success" role="status">{{ message }}</p>
      }

      <div class="segmented" role="tablist" aria-label="Filter categories">
        <button type="button" role="tab" class="segment" [class.is-active]="showActive()" [attr.aria-selected]="showActive()" (click)="showActive.set(true)">
          Active<small>{{ finance.activeCategories().length }}</small>
        </button>
        <button type="button" role="tab" class="segment" [class.is-active]="!showActive()" [attr.aria-selected]="!showActive()" (click)="showActive.set(false)">
          Inactive<small>{{ finance.inactiveCategories().length }}</small>
        </button>
      </div>

      @if (!finance.loaded()) {
        <div class="card-grid">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton" style="height: 9rem"></div>
          }
        </div>
      } @else {
        <div class="card-grid">
          @for (category of visible(); track category.id) {
            <article class="card tile" [class.tile--inactive]="!category.isActive">
              <div class="tile__top">
                <span class="icon-tile" [class.icon-tile--neutral]="!category.isActive">
                  <svg pIcon="tag" size="18" aria-hidden="true"></svg>
                </span>
                @if (category.isActive) {
                  <span class="flex gap-1">
                    <button type="button" class="icon-btn" [attr.aria-label]="'Edit ' + category.name" (click)="openEditor(category)">
                      <svg pIcon="pencil" size="14" aria-hidden="true"></svg>
                    </button>
                    <button type="button" class="icon-btn" [attr.aria-label]="'Deactivate ' + category.name" (click)="confirmTarget.set(category)">
                      <svg pIcon="ban" size="14" aria-hidden="true"></svg>
                    </button>
                  </span>
                } @else {
                  <span class="pill">Inactive</span>
                }
              </div>
              <h3 class="tile__title">{{ category.name }}</h3>
              <p class="tile__text">{{ category.description || 'No description' }}</p>
            </article>
          } @empty {
            <div class="empty" style="grid-column: 1 / -1">
              <strong>{{ showActive() ? 'No categories yet' : 'No inactive categories' }}</strong>
              @if (showActive()) {
                Categories classify deposits, withdrawals and transfers.
              }
            </div>
          }
        </div>
      }
    </div>

    <!-- New / edit -->
    <app-sheet [(open)]="editorOpen" [title]="editing() ? 'Edit category' : 'New category'">
      <form class="form" (submit)="$event.preventDefault(); save(name.value, description.value)" novalidate>
        @if (error(); as message) {
          <p class="alert alert--error" role="alert">{{ message }}</p>
        }
        <label class="field">
          <span class="field__label">Name</span>
          <input #name class="input" [class.is-invalid]="nameError()" [value]="editing()?.name ?? ''" placeholder="E.g. Groceries" (input)="nameError.set(false)" />
          @if (nameError()) {
            <p class="field__error">Give the category a name.</p>
          }
        </label>
        <label class="field">
          <span class="field__label">Description <span class="text-surface-400">(optional)</span></span>
          <input #description class="input" [value]="editing()?.description ?? ''" placeholder="What goes in this category?" />
        </label>
        <div class="sheet-actions">
          <button type="button" class="btn btn--secondary" (click)="editorOpen.set(false)">Cancel</button>
          <button type="submit" class="btn btn--primary" [disabled]="saving()">
            @if (saving()) {
              <span class="spinner" aria-hidden="true"></span>
            }
            {{ editing() ? 'Save' : 'Create' }}
          </button>
        </div>
      </form>
    </app-sheet>

    <!-- Deactivate -->
    <app-sheet
      [open]="!!confirmTarget()"
      (openChange)="!$event && confirmTarget.set(null)"
      [title]="'Deactivate “' + (confirmTarget()?.name ?? '') + '”?'"
      subtitle="Past transactions keep this category, but it can’t be used for new ones. This can’t be undone."
    >
      @if (error(); as message) {
        <p class="alert alert--error" role="alert">{{ message }}</p>
      }
      <div class="sheet-actions">
        <button type="button" class="btn btn--secondary" (click)="confirmTarget.set(null)">Cancel</button>
        <button type="button" class="btn btn--danger" [disabled]="saving()" (click)="deactivate()">Deactivate</button>
      </div>
    </app-sheet>
  `,
})
export class Categories {
  protected readonly finance = inject(FinanceService);

  protected readonly showActive = signal(true);
  protected readonly visible = computed(() =>
    this.showActive() ? this.finance.activeCategories() : this.finance.inactiveCategories(),
  );

  protected readonly editorOpen = signal(false);
  protected readonly editing = signal<CategoryDto | null>(null);
  protected readonly confirmTarget = signal<CategoryDto | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly nameError = signal(false);
  protected readonly notice = signal<string | null>(null);

  protected openEditor(category: CategoryDto | null): void {
    this.editing.set(category);
    this.error.set(null);
    this.nameError.set(false);
    this.editorOpen.set(true);
  }

  protected async save(name: string, description: string): Promise<void> {
    if (!name.trim()) {
      this.nameError.set(true);
      return;
    }
    const editing = this.editing();
    await this.run(async () => {
      if (editing) await this.finance.updateCategory(editing.id, name, description);
      else await this.finance.createCategory(name, description);
      this.editorOpen.set(false);
      this.notice.set(editing ? 'Category updated.' : `Category “${name.trim()}” created.`);
    });
  }

  protected async deactivate(): Promise<void> {
    const target = this.confirmTarget();
    if (!target) return;
    await this.run(async () => {
      await this.finance.deactivateCategory(target.id);
      this.confirmTarget.set(null);
      this.notice.set(`“${target.name}” moved to Archived.`);
    });
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      await task();
    } catch (err) {
      this.error.set(ApiError.from(err).message);
    } finally {
      this.saving.set(false);
    }
  }
}
