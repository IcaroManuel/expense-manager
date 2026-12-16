import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Notifications {
  readonly items = signal<{ id: number; text: string; kind: 'error' | 'success' }[]>([]);
  private id = 0;

  show(text: string, kind: 'error' | 'success' = 'success') {
    const id = ++this.id;
    this.items.update(items => [...items.slice(-2), { id, text, kind }]);
    setTimeout(() => this.items.update(items => items.filter(item => item.id !== id)), 4000);
  }

  error(text: string) {
    this.show(text, 'error');
  }
}
