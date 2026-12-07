import { Injectable } from '@angular/core';
import { notify, playBeep } from './alerts';

/** Fica num serviço para os testes poderem trocar o som e a notificação por versões falsas. */
@Injectable({ providedIn: 'root' })
export class AlertService {
  beep(): void {
    playBeep();
  }

  notify(message: string): void {
    notify(message);
  }
}
