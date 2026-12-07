export type Mode = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface Settings {
  focus: number;
  short: number;
  long: number;
  longEvery: number;
  autoStart: boolean;
  sound: boolean;
}

export interface TimerState {
  mode: Mode;
  status: TimerStatus;
  remainingMs: number;
  /** Momento (Date.now) em que o ciclo termina. Calcular pelo relógio evita o atraso acumulado do setInterval. */
  endsAt: number | null;
  /** Quantos focos foram concluídos neste ciclo, para saber quando vem a pausa longa. */
  completedFocus: number;
}

export interface Session {
  mode: Mode;
  minutes: number;
  finishedAt: string;
}

export interface TickResult {
  state: TimerState;
  finished: Session | null;
}

export const MINUTE = 60_000;

export const DEFAULT_SETTINGS: Settings = {
  focus: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  autoStart: false,
  sound: true,
};

export const MODES: Mode[] = ['focus', 'short', 'long'];

export const MODE_LABELS: Record<Mode, string> = {
  focus: 'Foco',
  short: 'Pausa curta',
  long: 'Pausa longa',
};

export const LIMITS = {
  focus: { min: 1, max: 90, label: 'Foco' },
  short: { min: 1, max: 30, label: 'Pausa curta' },
  long: { min: 1, max: 60, label: 'Pausa longa' },
  longEvery: { min: 2, max: 8, label: 'Pausa longa a cada' },
} as const;

export type NumericSetting = keyof typeof LIMITS;

export function durationMs(settings: Settings, mode: Mode): number {
  return settings[mode] * MINUTE;
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Depois de um foco vem pausa curta, e a cada N focos uma pausa longa. Depois de qualquer pausa, foco. */
export function nextMode(mode: Mode, completedFocus: number, longEvery: number): Mode {
  if (mode !== 'focus') return 'focus';
  return completedFocus > 0 && completedFocus % longEvery === 0 ? 'long' : 'short';
}

export function createTimer(settings: Settings, mode: Mode = 'focus'): TimerState {
  return { mode, status: 'idle', remainingMs: durationMs(settings, mode), endsAt: null, completedFocus: 0 };
}

export function start(state: TimerState, now: number): TimerState {
  if (state.status === 'running') return state;
  return { ...state, status: 'running', endsAt: now + state.remainingMs };
}

export function pause(state: TimerState, now: number): TimerState {
  if (state.status !== 'running' || state.endsAt === null) return state;
  return { ...state, status: 'paused', remainingMs: Math.max(0, state.endsAt - now), endsAt: null };
}

export function reset(state: TimerState, settings: Settings): TimerState {
  return { ...state, status: 'idle', remainingMs: durationMs(settings, state.mode), endsAt: null };
}

export function switchMode(state: TimerState, mode: Mode, settings: Settings): TimerState {
  return { ...state, mode, status: 'idle', remainingMs: durationMs(settings, mode), endsAt: null };
}

/** Pula para o próximo ciclo sem registrar sessão. */
export function skip(state: TimerState, settings: Settings): TimerState {
  const mode = nextMode(state.mode, state.completedFocus + (state.mode === 'focus' ? 1 : 0), settings.longEvery);
  return { ...switchMode(state, mode, settings), completedFocus: state.completedFocus + (state.mode === 'focus' ? 1 : 0) };
}

export function tick(state: TimerState, now: number, settings: Settings): TickResult {
  if (state.status !== 'running' || state.endsAt === null) return { state, finished: null };

  const remainingMs = state.endsAt - now;
  if (remainingMs > 0) return { state: { ...state, remainingMs }, finished: null };

  const finished: Session = {
    mode: state.mode,
    minutes: settings[state.mode],
    finishedAt: new Date(state.endsAt).toISOString(),
  };
  const completedFocus = state.completedFocus + (state.mode === 'focus' ? 1 : 0);
  const mode = nextMode(state.mode, completedFocus, settings.longEvery);
  const next: TimerState = { mode, status: 'idle', remainingMs: durationMs(settings, mode), endsAt: null, completedFocus };
  return { state: settings.autoStart ? start(next, now) : next, finished };
}

/** Quando as configurações mudam com o timer parado, o tempo do modo atual acompanha. */
export function applySettings(state: TimerState, settings: Settings): TimerState {
  return state.status === 'idle' ? { ...state, remainingMs: durationMs(settings, state.mode) } : state;
}

export function progress(state: TimerState, settings: Settings): number {
  const total = durationMs(settings, state.mode);
  return total > 0 ? Math.min(1, Math.max(0, 1 - state.remainingMs / total)) : 0;
}

export function validateSettings(values: Record<NumericSetting, number>): Partial<Record<NumericSetting, string>> {
  const errors: Partial<Record<NumericSetting, string>> = {};
  for (const key of Object.keys(LIMITS) as NumericSetting[]) {
    const { min, max, label } = LIMITS[key];
    const value = values[key];
    if (!Number.isInteger(value) || value < min || value > max) {
      errors[key] = `${label}: use um número inteiro entre ${min} e ${max}.`;
    }
  }
  return errors;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function todayFocus(history: Session[], now: Date): { count: number; minutes: number } {
  const today = history.filter((s) => s.mode === 'focus' && sameDay(new Date(s.finishedAt), now));
  return { count: today.length, minutes: today.reduce((sum, s) => sum + s.minutes, 0) };
}

export function addSession(history: Session[], session: Session, limit = 100): Session[] {
  return [session, ...history].slice(0, limit);
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function pomodorosLabel(count: number): string {
  return count === 1 ? '1 pomodoro' : `${count} pomodoros`;
}
