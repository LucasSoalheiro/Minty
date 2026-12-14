import { ChangeDetectionStrategy, Component, ElementRef, effect, input, model, viewChild } from '@angular/core';

/**
 * Modal sheet built on the native <dialog> (focus trap, Esc and inert background for free).
 * Bottom sheet on mobile, centered card on desktop; enters and leaves along the same path.
 */
@Component({
  selector: 'app-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="sheet" (cancel)="$event.preventDefault(); open.set(false)" (click)="onBackdrop($event)" [attr.aria-labelledby]="titleId">
      <div class="sheet__body">
        <span class="sheet__grabber" aria-hidden="true"></span>
        <header class="sheet__head">
          <h2 [id]="titleId">{{ title() }}</h2>
          @if (subtitle()) {
            <p>{{ subtitle() }}</p>
          }
        </header>
        <ng-content />
      </div>
    </dialog>
  `,
  styles: `
    .sheet {
      width: 100%;
      max-width: 100%;
      max-height: 90dvh;
      margin: auto auto 0;
      padding: 0;
      border: 0;
      border-radius: 1.5rem 1.5rem 0 0;
      background: var(--p-surface-50);
      box-shadow: 0 -10px 40px rgb(15 23 42 / 0.2);
      color: var(--p-surface-900);
      transform: translateY(100%);
      transition:
        transform 420ms cubic-bezier(0.32, 0.72, 0, 1),
        overlay 420ms allow-discrete,
        display 420ms allow-discrete;

      &[open] {
        transform: translateY(0);

        @starting-style {
          transform: translateY(100%);
        }
      }

      &::backdrop {
        background: rgb(15 23 42 / 0);
        transition:
          background-color 300ms ease-out,
          overlay 300ms allow-discrete,
          display 300ms allow-discrete;
      }

      &[open]::backdrop {
        background: rgb(15 23 42 / 0.35);

        @starting-style {
          background: rgb(15 23 42 / 0);
        }
      }

      @media (min-width: 640px) {
        max-width: 28rem;
        margin: auto;
        border-radius: 1.5rem;
        box-shadow: 0 30px 80px -20px rgb(15 23 42 / 0.45);
        transform: translateY(12px) scale(0.97);
        opacity: 0;
        transition:
          transform 320ms cubic-bezier(0.32, 0.72, 0, 1),
          opacity 200ms ease-out,
          overlay 320ms allow-discrete,
          display 320ms allow-discrete;

        &[open] {
          transform: none;
          opacity: 1;

          @starting-style {
            transform: translateY(12px) scale(0.97);
            opacity: 0;
          }
        }
      }
    }

    .sheet__body {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      padding: 0.5rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom));

      @media (min-width: 640px) {
        padding: 1.5rem;
      }
    }

    .sheet__grabber {
      align-self: center;
      width: 2.25rem;
      height: 0.3125rem;
      border-radius: 999px;
      background: var(--p-surface-300);

      @media (min-width: 640px) {
        display: none;
      }
    }

    .sheet__head {
      h2 {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 700;
        letter-spacing: -0.02em;
      }

      p {
        margin: 0.25rem 0 0;
        font-size: 0.9375rem;
        color: var(--p-surface-500);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .sheet,
      .sheet[open] {
        transform: none;
        transition: opacity 200ms ease;
      }
    }
  `,
})
export class Sheet {
  readonly open = model(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string>();

  private static nextId = 0;
  protected readonly titleId = `sheet-title-${Sheet.nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) el.showModal();
      if (!this.open() && el.open) el.close();
    });
  }

  /** Clicking the dimmed area (the dialog element itself, outside the body) closes it. */
  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.open.set(false);
  }
}
