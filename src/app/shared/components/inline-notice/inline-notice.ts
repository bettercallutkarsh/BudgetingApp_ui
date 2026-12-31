import { Component, computed, effect, input, signal } from '@angular/core';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-inline-notice',
  template: `
    <div
      class="inline-notice"
      [class.inline-notice--open]="isOpen()"
      [attr.aria-hidden]="isOpen() ? null : 'true'"
    >
      <div class="inline-notice__inner">
        <div
          class="alert"
          [class.alert-info]="tone() === 'info'"
          [class.alert-success]="tone() === 'success'"
          [class.alert-warning]="tone() === 'warning'"
          [class.alert-danger]="tone() === 'danger'"
          [attr.role]="role()"
        >
          {{ displayMessage() }}
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .inline-notice {
      display: grid;
      grid-template-rows: 0fr;
      margin-bottom: 0;
      opacity: 0;
      transition:
        grid-template-rows 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
        opacity 180ms ease,
        margin-bottom 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .inline-notice--open {
      grid-template-rows: 1fr;
      margin-bottom: var(--space-4);
      opacity: 1;
    }

    .inline-notice__inner {
      min-height: 0;
      overflow: hidden;
    }

    .inline-notice__inner > .alert {
      transform: translateY(-4px);
      transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .inline-notice--open .inline-notice__inner > .alert {
      transform: translateY(0);
    }

    @media (prefers-reduced-motion: reduce) {
      .inline-notice,
      .inline-notice__inner > .alert {
        transition-duration: 0.01ms;
      }
    }
  `,
})
export class InlineNoticeComponent {
  readonly message = input<string | null>(null);
  readonly tone = input<NoticeTone>('info');

  private readonly lastMessage = signal('');

  protected readonly isOpen = computed(() => !!this.message());
  protected readonly displayMessage = computed(() => this.message() ?? this.lastMessage());
  protected readonly role = computed(() => (this.tone() === 'danger' ? 'alert' : 'status'));

  constructor() {
    effect(() => {
      const message = this.message();
      if (message) {
        this.lastMessage.set(message);
      }
    });
  }
}
