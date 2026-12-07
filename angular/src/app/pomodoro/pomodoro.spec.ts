import {
  DEFAULT_SETTINGS,
  MINUTE,
  addSession,
  applySettings,
  createTimer,
  formatTime,
  nextMode,
  pause,
  pomodorosLabel,
  progress,
  reset,
  skip,
  start,
  switchMode,
  tick,
  todayFocus,
  validateSettings,
  type Session,
  type Settings,
} from './pomodoro';

const settings: Settings = { ...DEFAULT_SETTINGS, focus: 25, short: 5, long: 15, longEvery: 4 };
const T0 = new Date(2026, 11, 7, 9, 0, 0).getTime();

describe('formatTime', () => {
  it('mostra minutos e segundos com dois dígitos, arredondando para cima', () => {
    expect(formatTime(25 * MINUTE)).toBe('25:00');
    expect(formatTime(61_000)).toBe('01:01');
    expect(formatTime(59_001)).toBe('01:00');
    expect(formatTime(400)).toBe('00:01');
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-500)).toBe('00:00');
  });
});

describe('nextMode', () => {
  it('alterna foco e pausa curta, com pausa longa a cada N focos', () => {
    expect(nextMode('focus', 1, 4)).toBe('short');
    expect(nextMode('focus', 3, 4)).toBe('short');
    expect(nextMode('focus', 4, 4)).toBe('long');
    expect(nextMode('focus', 8, 4)).toBe('long');
    expect(nextMode('short', 1, 4)).toBe('focus');
    expect(nextMode('long', 4, 4)).toBe('focus');
  });
});

describe('ciclo do timer', () => {
  it('começa parado no foco com o tempo cheio', () => {
    expect(createTimer(settings)).toEqual({ mode: 'focus', status: 'idle', remainingMs: 25 * MINUTE, endsAt: null, completedFocus: 0 });
  });

  it('conta pelo relógio e pausa guardando o que falta', () => {
    let state = start(createTimer(settings), T0);
    expect(state.endsAt).toBe(T0 + 25 * MINUTE);

    state = tick(state, T0 + 10 * MINUTE, settings).state;
    expect(state.remainingMs).toBe(15 * MINUTE);

    state = pause(state, T0 + 10 * MINUTE + 30_000);
    expect(state).toMatchObject({ status: 'paused', remainingMs: 14.5 * MINUTE, endsAt: null });

    // pausado, o tempo não anda
    expect(tick(state, T0 + 20 * MINUTE, settings).state.remainingMs).toBe(14.5 * MINUTE);

    state = start(state, T0 + 20 * MINUTE);
    expect(state.endsAt).toBe(T0 + 20 * MINUTE + 14.5 * MINUTE);
  });

  it('ignora start quando já está rodando e pause quando não está', () => {
    const running = start(createTimer(settings), T0);
    expect(start(running, T0 + 5000)).toBe(running);
    const idle = createTimer(settings);
    expect(pause(idle, T0)).toBe(idle);
  });

  it('reseta para o tempo cheio do modo atual', () => {
    const state = pause(start(createTimer(settings, 'short'), T0), T0 + MINUTE);
    expect(reset(state, settings)).toMatchObject({ mode: 'short', status: 'idle', remainingMs: 5 * MINUTE });
  });

  it('ao terminar o foco registra a sessão e prepara a pausa curta', () => {
    const running = start(createTimer(settings), T0);
    const { state, finished } = tick(running, T0 + 25 * MINUTE + 200, settings);
    expect(finished).toEqual({ mode: 'focus', minutes: 25, finishedAt: new Date(T0 + 25 * MINUTE).toISOString() });
    expect(state).toEqual({ mode: 'short', status: 'idle', remainingMs: 5 * MINUTE, endsAt: null, completedFocus: 1 });
  });

  it('com início automático já começa o próximo ciclo', () => {
    const auto = { ...settings, autoStart: true };
    const now = T0 + 25 * MINUTE;
    const { state } = tick(start(createTimer(auto), T0), now, auto);
    expect(state).toMatchObject({ mode: 'short', status: 'running', endsAt: now + 5 * MINUTE });
  });

  it('chega na pausa longa depois do quarto foco', () => {
    let state = { ...createTimer(settings), completedFocus: 3 };
    state = tick(start(state, T0), T0 + 25 * MINUTE, settings).state;
    expect(state.mode).toBe('long');
    expect(state.completedFocus).toBe(4);
  });

  it('pular avança o ciclo sem registrar sessão', () => {
    let state = skip(createTimer(settings), settings);
    expect(state).toMatchObject({ mode: 'short', completedFocus: 1, status: 'idle' });
    state = skip(state, settings);
    expect(state).toMatchObject({ mode: 'focus', completedFocus: 1 });
  });

  it('trocar de modo para o timer e usa a duração do novo modo', () => {
    const state = switchMode(start(createTimer(settings), T0), 'long', settings);
    expect(state).toMatchObject({ mode: 'long', status: 'idle', remainingMs: 15 * MINUTE, endsAt: null });
  });

  it('aplica novas durações só quando o timer está parado', () => {
    const changed = { ...settings, focus: 50 };
    expect(applySettings(createTimer(settings), changed).remainingMs).toBe(50 * MINUTE);
    const running = start(createTimer(settings), T0);
    expect(applySettings(running, changed)).toBe(running);
  });

  it('calcula o progresso entre 0 e 1', () => {
    const state = tick(start(createTimer(settings), T0), T0 + 5 * MINUTE, settings).state;
    expect(progress(createTimer(settings), settings)).toBe(0);
    expect(progress(state, settings)).toBeCloseTo(0.2);
  });
});

describe('validateSettings', () => {
  it('aceita valores dentro dos limites', () => {
    expect(validateSettings({ focus: 25, short: 5, long: 15, longEvery: 4 })).toEqual({});
  });

  it('explica cada valor fora do limite ou quebrado', () => {
    const errors = validateSettings({ focus: 0, short: 31, long: 2.5, longEvery: Number.NaN });
    expect(errors.focus).toBe('Foco: use um número inteiro entre 1 e 90.');
    expect(errors.short).toContain('entre 1 e 30');
    expect(errors.long).toContain('inteiro');
    expect(errors.longEvery).toContain('entre 2 e 8');
  });
});

describe('histórico', () => {
  const now = new Date(2026, 11, 7, 18, 0);
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0).toISOString();
  const history: Session[] = [
    { mode: 'focus', minutes: 25, finishedAt: at(7, 9) },
    { mode: 'short', minutes: 5, finishedAt: at(7, 9) },
    { mode: 'focus', minutes: 50, finishedAt: at(7, 11) },
    { mode: 'focus', minutes: 25, finishedAt: at(6, 22) },
  ];

  it('conta só os focos de hoje e soma os minutos', () => {
    expect(todayFocus(history, now)).toEqual({ count: 2, minutes: 75 });
    expect(todayFocus([], now)).toEqual({ count: 0, minutes: 0 });
  });

  it('adiciona a sessão no topo e respeita o limite', () => {
    const session: Session = { mode: 'long', minutes: 15, finishedAt: at(7, 12) };
    const updated = addSession(history, session, 3);
    expect(updated).toHaveLength(3);
    expect(updated[0]).toBe(session);
  });

  it('usa singular e plural', () => {
    expect(pomodorosLabel(1)).toBe('1 pomodoro');
    expect(pomodorosLabel(0)).toBe('0 pomodoros');
  });
});
