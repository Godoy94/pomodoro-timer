import { DEFAULT_SETTINGS, type Session } from './pomodoro';
import { HISTORY_KEY, SETTINGS_KEY, readHistory, readSettings, writeHistory, writeSettings } from './storage';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe('configurações salvas', () => {
  it('usa o padrão quando não tem nada ou o JSON está quebrado', () => {
    expect(readSettings(memoryStorage())).toEqual(DEFAULT_SETTINGS);
    expect(readSettings(memoryStorage({ [SETTINGS_KEY]: '{oops' }))).toEqual(DEFAULT_SETTINGS);
  });

  it('aproveita os campos válidos e descarta os inválidos', () => {
    const saved = JSON.stringify({ focus: 50, short: 999, long: '15', longEvery: 3, autoStart: true, sound: 'sim' });
    expect(readSettings(memoryStorage({ [SETTINGS_KEY]: saved }))).toEqual({
      ...DEFAULT_SETTINGS,
      focus: 50,
      longEvery: 3,
      autoStart: true,
    });
  });

  it('grava e lê de volta', () => {
    const storage = memoryStorage();
    const settings = { ...DEFAULT_SETTINGS, focus: 45, sound: false };
    writeSettings(storage, settings);
    expect(readSettings(storage)).toEqual(settings);
  });
});

describe('histórico salvo', () => {
  const session: Session = { mode: 'focus', minutes: 25, finishedAt: '2026-12-07T12:00:00.000Z' };

  it('lê só as sessões válidas', () => {
    const saved = JSON.stringify([session, { mode: 'nap', minutes: 5, finishedAt: session.finishedAt }, { mode: 'focus', minutes: 25, finishedAt: 'ontem' }, null]);
    expect(readHistory(memoryStorage({ [HISTORY_KEY]: saved }))).toEqual([session]);
    expect(readHistory(memoryStorage({ [HISTORY_KEY]: '{"a":1}' }))).toEqual([]);
  });

  it('não quebra quando o storage recusa gravar', () => {
    const storage = { setItem: () => { throw new Error('QuotaExceededError') } };
    expect(() => writeHistory(storage, [session])).not.toThrow();
  });
});
