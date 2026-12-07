import { MODE_LABELS, type Mode } from './pomodoro';

/** Bipe curto com Web Audio, sem precisar de arquivo de som. */
export function playBeep(): void {
  const AudioCtx = globalThis.AudioContext;
  if (!AudioCtx) return;
  try {
    const context = new AudioCtx();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.6);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.6);
    oscillator.onended = () => void context.close();
  } catch {
    // navegador bloqueou o áudio: tudo bem, o aviso na tela continua
  }
}

export function notificationsSupported(): boolean {
  return typeof globalThis.Notification !== 'undefined';
}

export function finishedMessage(finished: Mode, next: Mode): string {
  return finished === 'focus'
    ? `Foco concluído! Hora da ${MODE_LABELS[next].toLowerCase()}.`
    : `${MODE_LABELS[finished]} acabou. Bora focar de novo?`;
}

export function notify(message: string): void {
  if (notificationsSupported() && Notification.permission === 'granted') {
    try {
      new Notification('Pomodoro', { body: message });
    } catch {
      // alguns navegadores móveis só permitem notificação via service worker
    }
  }
}
