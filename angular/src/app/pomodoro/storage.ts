import { DEFAULT_SETTINGS, LIMITS, MODES, type NumericSetting, type Session, type Settings } from './pomodoro';

export const SETTINGS_KEY = 'pomodoro:configuracoes';
export const HISTORY_KEY = 'pomodoro:historico';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

function readJson(storage: ReadableStorage, key: string): unknown {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(storage: WritableStorage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // sem espaço ou modo privado: segue só na memória
  }
}

export function readSettings(storage: ReadableStorage): Settings {
  const saved = readJson(storage, SETTINGS_KEY);
  if (!saved || typeof saved !== 'object') return { ...DEFAULT_SETTINGS };
  const data = saved as Record<string, unknown>;
  const settings: Settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(LIMITS) as NumericSetting[]) {
    const value = data[key];
    const { min, max } = LIMITS[key];
    if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max) settings[key] = value;
  }
  if (typeof data['autoStart'] === 'boolean') settings.autoStart = data['autoStart'];
  if (typeof data['sound'] === 'boolean') settings.sound = data['sound'];
  return settings;
}

export function writeSettings(storage: WritableStorage, settings: Settings): void {
  write(storage, SETTINGS_KEY, settings);
}

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  return (
    MODES.includes(s['mode'] as Session['mode']) &&
    typeof s['minutes'] === 'number' &&
    typeof s['finishedAt'] === 'string' &&
    !Number.isNaN(Date.parse(s['finishedAt']))
  );
}

export function readHistory(storage: ReadableStorage): Session[] {
  const saved = readJson(storage, HISTORY_KEY);
  return Array.isArray(saved) ? saved.filter(isSession) : [];
}

export function writeHistory(storage: WritableStorage, history: Session[]): void {
  write(storage, HISTORY_KEY, history);
}
