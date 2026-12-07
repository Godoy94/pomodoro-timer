import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { AlertService } from './pomodoro/alert.service';
import { HISTORY_KEY, SETTINGS_KEY } from './pomodoro/storage';

const alerts = { beep: vi.fn(), notify: vi.fn() };

const MINUTE = 60_000;

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let element: HTMLElement;

  const time = () => element.querySelector('[role=timer]')?.textContent?.trim();
  const text = () => element.textContent ?? '';
  const testId = (id: string) => element.querySelector(`[data-testid=${id}]`);
  function button(label: string): HTMLButtonElement {
    const found = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === label);
    if (!found) throw new Error(`Botão "${label}" não encontrado`);
    return found;
  }
  function click(target: HTMLElement) {
    target.click();
    fixture.detectChanges();
  }
  function advance(ms: number) {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }
  function type(selector: string, value: string) {
    const input = element.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
  function checkbox(label: string): HTMLInputElement {
    const found = Array.from(element.querySelectorAll('label')).find((l) => l.textContent?.includes(label));
    return found!.querySelector('input')!;
  }

  function createApp() {
    fixture = TestBed.createComponent(App);
    element = fixture.nativeElement;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 9, 0, 0));
    alerts.beep.mockClear();
    alerts.notify.mockClear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: AlertService, useValue: alerts }],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('começa no foco com 25 minutos e nada no histórico', () => {
    createApp();
    expect(time()).toBe('25:00');
    expect(button('Foco').getAttribute('aria-pressed')).toBe('true');
    expect(testId('today-count')?.textContent).toBe('0');
    expect(text()).toContain('Nenhuma sessão concluída ainda');
  });

  it('conta o tempo, pausa e continua de onde parou', () => {
    createApp();
    click(button('Iniciar'));
    advance(MINUTE);
    expect(time()).toBe('24:00');
    expect(document.title).toBe('24:00 · Foco');

    click(button('Pausar'));
    advance(5 * MINUTE);
    expect(time()).toBe('24:00');

    click(button('Continuar'));
    advance(30_000);
    expect(time()).toBe('23:30');
  });

  it('reinicia o ciclo atual', () => {
    createApp();
    click(button('Iniciar'));
    advance(3 * MINUTE);
    click(button('Reiniciar'));
    expect(time()).toBe('25:00');
    expect(button('Iniciar')).toBeTruthy();
    advance(MINUTE);
    expect(time()).toBe('25:00');
  });

  it('ao fim do foco registra a sessão, toca o som e vai para a pausa curta', () => {
    createApp();
    click(button('Iniciar'));
    advance(25 * MINUTE);

    expect(text()).toContain('Foco concluído! Hora da pausa curta.');
    expect(button('Pausa curta').getAttribute('aria-pressed')).toBe('true');
    expect(time()).toBe('05:00');
    expect(testId('today-count')?.textContent).toBe('1');
    expect(testId('today-minutes')?.textContent).toBe('25');
    expect(testId('history')?.textContent).toContain('Foco · 25 min');
    expect(alerts.beep).toHaveBeenCalledTimes(1);
    expect(alerts.notify).toHaveBeenCalledWith('Foco concluído! Hora da pausa curta.');
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)).toHaveLength(1);

    advance(MINUTE);
    expect(time()).toBe('05:00');
  });

  it('troca de modo pelos botões', () => {
    createApp();
    click(button('Pausa longa'));
    expect(time()).toBe('15:00');
    click(button('Pausa curta'));
    expect(time()).toBe('05:00');
  });

  it('depois de quatro focos sugere a pausa longa', () => {
    createApp();
    for (let i = 0; i < 3; i++) {
      click(button('Pular'));
      click(button('Pular'));
    }
    expect(text()).toContain('Foco 4 de 4 até a pausa longa');
    click(button('Pular'));
    expect(button('Pausa longa').getAttribute('aria-pressed')).toBe('true');
    expect(testId('today-count')?.textContent).toBe('0');
  });

  it('valida as configurações antes de salvar', () => {
    createApp();
    type('#config-focus', '0');
    click(button('Salvar'));

    expect(element.querySelector('#config-focus')?.getAttribute('aria-invalid')).toBe('true');
    expect(text()).toContain('Foco: use um número inteiro entre 1 e 90.');
    expect(localStorage.getItem(SETTINGS_KEY)).toBeNull();
    expect(time()).toBe('25:00');
  });

  it('salva novas durações e atualiza o timer parado', () => {
    createApp();
    type('#config-focus', '50');
    click(button('Salvar'));

    expect(text()).toContain('Configurações salvas.');
    expect(time()).toBe('50:00');
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!)).toMatchObject({ focus: 50 });
  });

  it('com início automático e sem som, emenda a pausa sem bipe', () => {
    createApp();
    click(checkbox('Começar o próximo ciclo sozinho'));
    click(checkbox('Tocar um som quando o ciclo acabar'));
    click(button('Salvar'));

    click(button('Iniciar'));
    advance(26 * MINUTE);
    expect(time()).toBe('04:00');
    expect(button('Pausar')).toBeTruthy();
    expect(alerts.beep).not.toHaveBeenCalled();
  });

  it('carrega o histórico salvo e permite limpar', () => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        { mode: 'focus', minutes: 25, finishedAt: new Date(2026, 11, 7, 8, 30).toISOString() },
        { mode: 'focus', minutes: 25, finishedAt: new Date(2026, 11, 6, 20, 0).toISOString() },
      ]),
    );
    createApp();
    expect(testId('today-count')?.textContent).toBe('1');
    expect(testId('history')?.querySelectorAll('li')).toHaveLength(2);

    click(button('Limpar histórico'));
    expect(testId('history')).toBeNull();
    expect(localStorage.getItem(HISTORY_KEY)).toBe('[]');
  });
});
