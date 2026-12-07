import { Component, input, output } from '@angular/core';
import { MODE_LABELS, Session, formatClock, pomodorosLabel } from '../pomodoro/pomodoro';

@Component({
  selector: 'app-history-panel',
  template: `
    <section aria-labelledby="titulo-historico" class="flex flex-col gap-4 rounded-2xl bg-white p-5 text-slate-800 shadow-sm">
      <div class="flex items-center justify-between gap-3">
        <h2 id="titulo-historico" class="text-lg font-bold">Hoje</h2>
        @if (history().length > 0) {
          <button type="button" (click)="clear.emit()" class="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
            Limpar histórico
          </button>
        }
      </div>
      <dl class="grid grid-cols-2 gap-3">
        <div class="rounded-xl bg-rose-50 p-3">
          <dt class="text-xs text-rose-700">Pomodoros</dt>
          <dd class="text-2xl font-bold text-rose-900" data-testid="today-count">{{ today().count }}</dd>
        </div>
        <div class="rounded-xl bg-rose-50 p-3">
          <dt class="text-xs text-rose-700">Minutos de foco</dt>
          <dd class="text-2xl font-bold text-rose-900" data-testid="today-minutes">{{ today().minutes }}</dd>
        </div>
      </dl>
      <p class="sr-only">{{ pomodorosLabel(today().count) }} hoje</p>
      @if (history().length === 0) {
        <p class="text-sm text-slate-500">Nenhuma sessão concluída ainda. A primeira é a mais difícil. 💪</p>
      } @else {
        <ul class="flex flex-col divide-y divide-slate-100 text-sm" aria-label="Sessões recentes" data-testid="history">
          @for (session of history().slice(0, 8); track $index) {
            <li class="flex items-center justify-between py-2">
              <span class="flex items-center gap-2">
                <span aria-hidden="true">{{ session.mode === 'focus' ? '🍅' : '☕' }}</span>
                {{ labels[session.mode] }} · {{ session.minutes }} min
              </span>
              <span class="text-slate-500">{{ formatClock(session.finishedAt) }}</span>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class HistoryPanel {
  readonly history = input.required<Session[]>();
  readonly today = input.required<{ count: number; minutes: number }>();
  readonly clear = output<void>();

  protected readonly labels = MODE_LABELS;
  protected readonly formatClock = formatClock;
  protected readonly pomodorosLabel = pomodorosLabel;
}
