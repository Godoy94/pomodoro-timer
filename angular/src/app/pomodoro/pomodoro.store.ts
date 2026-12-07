import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { AlertService } from './alert.service';
import { finishedMessage } from './alerts';
import {
  Mode,
  Session,
  Settings,
  TimerState,
  addSession,
  applySettings,
  createTimer,
  pause,
  progress,
  reset,
  skip,
  start,
  switchMode,
  tick,
  todayFocus,
} from './pomodoro';
import { readHistory, readSettings, writeHistory, writeSettings } from './storage';

const TICK_MS = 250;

@Injectable({ providedIn: 'root' })
export class PomodoroStore implements OnDestroy {
  private readonly alerts = inject(AlertService);
  private readonly settingsState = signal<Settings>(readSettings(localStorage));
  private readonly timerState = signal<TimerState>(createTimer(this.settingsState()));
  private readonly historyState = signal<Session[]>(readHistory(localStorage));
  private readonly messageState = signal<string | null>(null);
  private readonly todayState = signal(todayFocus(this.historyState(), new Date()));
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly settings = this.settingsState.asReadonly();
  readonly timer = this.timerState.asReadonly();
  readonly history = this.historyState.asReadonly();
  readonly message = this.messageState.asReadonly();
  readonly today = this.todayState.asReadonly();
  readonly progress = computed(() => progress(this.timerState(), this.settingsState()));

  start(): void {
    this.messageState.set(null);
    this.update(start(this.timerState(), Date.now()));
  }

  pause(): void {
    this.update(pause(this.timerState(), Date.now()));
  }

  reset(): void {
    this.update(reset(this.timerState(), this.settingsState()));
  }

  skip(): void {
    this.messageState.set(null);
    this.update(skip(this.timerState(), this.settingsState()));
  }

  selectMode(mode: Mode): void {
    this.messageState.set(null);
    this.update(switchMode(this.timerState(), mode, this.settingsState()));
  }

  saveSettings(settings: Settings): void {
    this.settingsState.set(settings);
    writeSettings(localStorage, settings);
    this.update(applySettings(this.timerState(), settings));
  }

  clearHistory(): void {
    this.historyState.set([]);
    this.todayState.set({ count: 0, minutes: 0 });
    writeHistory(localStorage, []);
  }

  ngOnDestroy(): void {
    this.stopTicking();
  }

  private update(next: TimerState): void {
    this.timerState.set(next);
    if (next.status === 'running') this.startTicking();
    else this.stopTicking();
  }

  private startTicking(): void {
    if (this.intervalId !== null) return;
    this.intervalId = setInterval(() => {
      const { state, finished } = tick(this.timerState(), Date.now(), this.settingsState());
      this.update(state);
      if (finished) this.finish(finished, state.mode);
    }, TICK_MS);
  }

  private stopTicking(): void {
    if (this.intervalId === null) return;
    clearInterval(this.intervalId);
    this.intervalId = null;
  }

  private finish(session: Session, next: Mode): void {
    const updated = addSession(this.historyState(), session);
    this.historyState.set(updated);
    this.todayState.set(todayFocus(updated, new Date()));
    writeHistory(localStorage, updated);

    const text = finishedMessage(session.mode, next);
    this.messageState.set(text);
    if (this.settingsState().sound) this.alerts.beep();
    this.alerts.notify(text);
  }
}
