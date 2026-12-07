import { Component, effect, inject } from '@angular/core';
import { HistoryPanel } from './components/history-panel';
import { NotificationButton } from './components/notification-button';
import { SettingsForm } from './components/settings-form';
import { TimerDial } from './components/timer-dial';
import { MODES, MODE_LABELS, Mode, formatTime } from './pomodoro/pomodoro';
import { PomodoroStore } from './pomodoro/pomodoro.store';

const BACKGROUNDS: Record<Mode, string> = {
  focus: 'from-rose-500 to-red-700',
  short: 'from-teal-500 to-emerald-700',
  long: 'from-sky-500 to-indigo-700',
};

@Component({
  selector: 'app-root',
  imports: [HistoryPanel, NotificationButton, SettingsForm, TimerDial],
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(PomodoroStore);
  protected readonly modes = MODES;
  protected readonly labels = MODE_LABELS;
  protected readonly backgrounds = BACKGROUNDS;

  constructor() {
    effect(() => {
      const timer = this.store.timer();
      document.title = timer.status === 'idle' ? 'Pomodoro' : `${formatTime(timer.remainingMs)} · ${MODE_LABELS[timer.mode]}`;
    });
  }

  protected toggle(): void {
    if (this.store.timer().status === 'running') this.store.pause();
    else this.store.start();
  }

  protected mainLabel(): string {
    const status = this.store.timer().status;
    return status === 'running' ? 'Pausar' : status === 'paused' ? 'Continuar' : 'Iniciar';
  }

  protected cycleHint(): string {
    const timer = this.store.timer();
    const every = this.store.settings().longEvery;
    return timer.mode === 'focus'
      ? `Foco ${(timer.completedFocus % every) + 1} de ${every} até a pausa longa`
      : 'Levanta, toma uma água e respira.';
  }
}
