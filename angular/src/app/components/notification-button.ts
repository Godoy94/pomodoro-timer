import { Component, signal } from '@angular/core';
import { notificationsSupported } from '../pomodoro/alerts';

@Component({
  selector: 'app-notification-button',
  template: `
    @switch (permission()) {
      @case ('granted') {
        <p class="text-sm text-white/80">🔔 Notificações ativadas</p>
      }
      @case ('denied') {
        <p class="text-sm text-white/80">🔕 Notificações bloqueadas no navegador</p>
      }
      @case ('default') {
        <button type="button" (click)="ask()" class="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50">
          🔔 Ativar notificações
        </button>
      }
    }
  `,
})
export class NotificationButton {
  protected readonly permission = signal<NotificationPermission | 'unsupported'>(
    notificationsSupported() ? Notification.permission : 'unsupported',
  );

  protected async ask(): Promise<void> {
    this.permission.set(await Notification.requestPermission());
  }
}
