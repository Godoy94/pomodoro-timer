import { finishedMessage, notify, playBeep } from './alerts';

describe('avisos de fim de ciclo', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('monta a mensagem de acordo com o ciclo', () => {
    expect(finishedMessage('focus', 'short')).toBe('Foco concluído! Hora da pausa curta.');
    expect(finishedMessage('focus', 'long')).toBe('Foco concluído! Hora da pausa longa.');
    expect(finishedMessage('short', 'focus')).toBe('Pausa curta acabou. Bora focar de novo?');
  });

  it('só cria a notificação com permissão concedida', () => {
    const created: string[] = [];
    class FakeNotification {
      static permission = 'denied';
      constructor(_title: string, options: { body: string }) {
        created.push(options.body);
      }
    }
    vi.stubGlobal('Notification', FakeNotification);
    notify('primeira');
    FakeNotification.permission = 'granted';
    notify('segunda');
    expect(created).toEqual(['segunda']);
  });

  it('não quebra quando o navegador não tem Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(() => playBeep()).not.toThrow();
  });
});
