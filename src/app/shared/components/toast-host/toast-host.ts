import { Component, HostListener, inject } from '@angular/core';
import { ToastService } from '../../../core/feedback/toast.service';

@Component({
  selector: 'app-toast-host',
  template: `
    <div class="toast-host" aria-live="polite" aria-atomic="false">
      @for (toast of toasts(); track toast.id) {
        <div
          class="toast"
          [class.toast--leaving]="toast.leaving"
          [class.toast--success]="toast.tone === 'success'"
          [class.toast--warning]="toast.tone === 'warning'"
          [class.toast--danger]="toast.tone === 'danger'"
          [attr.role]="toast.tone === 'danger' ? 'alert' : 'status'"
        >
          <span class="toast__dot" aria-hidden="true"></span>
          <p class="toast__message">{{ toast.message }}</p>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      pointer-events: none;
    }

    .toast-host {
      position: fixed;
      top: max(var(--space-4), env(safe-area-inset-top));
      left: 50%;
      z-index: 1200;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      width: min(24rem, calc(100vw - var(--space-6)));
      transform: translateX(-50%);
      pointer-events: none;
    }

    .toast {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      width: 100%;
      padding: var(--space-3) var(--space-4);
      background: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-left: 3px solid var(--state-info);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-elevated);
      color: var(--text-primary);
      font-size: 0.875rem;
      line-height: 1.5;
      pointer-events: auto;
      animation: toast-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }

    .toast--success {
      border-left-color: var(--state-success);
    }

    .toast--warning {
      border-left-color: var(--state-warning);
    }

    .toast--danger {
      border-left-color: var(--state-danger);
    }

    .toast--leaving {
      animation: toast-out 180ms cubic-bezier(0.4, 0, 1, 1) forwards;
    }

    .toast__dot {
      flex: none;
      width: 6px;
      height: 6px;
      margin-top: 0.46875rem;
      border-radius: var(--radius-full);
      background: var(--state-info);
    }

    .toast--success .toast__dot {
      background: var(--state-success);
    }

    .toast--warning .toast__dot {
      background: var(--state-warning);
    }

    .toast--danger .toast__dot {
      background: var(--state-danger);
    }

    .toast__message {
      margin: 0;
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(-8px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @keyframes toast-out {
      to {
        opacity: 0;
        transform: translateY(-6px) scale(0.98);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .toast,
      .toast--leaving {
        animation-duration: 0.01ms;
      }
    }
  `,
})
export class ToastHostComponent {
  private readonly toastService = inject(ToastService);

  protected readonly toasts = this.toastService.toasts;

  @HostListener('document:click')
  protected dismissToasts(): void {
    this.toastService.dismissAll();
  }
}
