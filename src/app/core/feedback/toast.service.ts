import { Injectable, signal } from '@angular/core';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastItem {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
  readonly leaving: boolean;
}

interface ToastOptions {
  readonly tone?: ToastTone;
  readonly duration?: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private sequence = 0;
  private readonly items = signal<ToastItem[]>([]);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly toasts = this.items.asReadonly();

  show(message: string, options: ToastOptions = {}): number {
    const id = ++this.sequence;
    const tone = options.tone ?? 'info';
    const duration = options.duration ?? 3600;

    this.items.update((items) => [...items, { id, message, tone, leaving: false }]);

    if (duration > 0) {
      this.timers.set(id, setTimeout(() => this.dismiss(id), duration));
    }

    return id;
  }

  dismiss(id: number): void {
    const current = this.items().find((item) => item.id === id);
    if (!current || current.leaving) {
      return;
    }

    this.clearTimer(id);
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, leaving: true } : item)),
    );

    this.timers.set(id, setTimeout(() => this.remove(id), 180));
  }

  dismissAll(): void {
    for (const item of this.items()) {
      this.dismiss(item.id);
    }
  }

  private remove(id: number): void {
    this.clearTimer(id);
    this.items.update((items) => items.filter((item) => item.id !== id));
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }
}
