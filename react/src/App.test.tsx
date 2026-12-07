import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import * as alerts from './lib/alerts'
import { HISTORY_KEY, SETTINGS_KEY } from './lib/storage'

vi.mock('./lib/alerts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lib/alerts')>()),
  playBeep: vi.fn(),
  notify: vi.fn(),
}))

const MINUTE = 60_000

// fireEvent é síncrono e convive melhor com os timers falsos do que o user-event
const user = {
  click: async (element: HTMLElement) => {
    fireEvent.click(element)
  },
  clear: async (element: HTMLElement) => {
    fireEvent.change(element, { target: { value: '' } })
  },
  type: async (element: HTMLElement, value: string) => {
    fireEvent.change(element, { target: { value } })
  },
}

function setup() {
  render(<App />)
  return user
}

function time() {
  return screen.getByRole('timer').textContent
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 7, 9, 0, 0))
  vi.mocked(alerts.playBeep).mockClear()
  vi.mocked(alerts.notify).mockClear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('App', () => {
  it('começa no foco com 25 minutos e nada no histórico', () => {
    setup()
    expect(time()).toBe('25:00')
    expect(screen.getByRole('button', { name: 'Foco' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('today-count')).toHaveTextContent('0')
    expect(screen.getByText(/Nenhuma sessão concluída ainda/)).toBeInTheDocument()
  })

  it('conta o tempo, pausa e continua de onde parou', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Iniciar' }))
    advance(MINUTE)
    expect(time()).toBe('24:00')
    expect(document.title).toBe('24:00 · Foco')

    await user.click(screen.getByRole('button', { name: 'Pausar' }))
    advance(5 * MINUTE)
    expect(time()).toBe('24:00')

    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    advance(30_000)
    expect(time()).toBe('23:30')
  })

  it('reinicia o ciclo atual', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Iniciar' }))
    advance(3 * MINUTE)
    await user.click(screen.getByRole('button', { name: 'Reiniciar' }))
    expect(time()).toBe('25:00')
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument()
    advance(MINUTE)
    expect(time()).toBe('25:00')
  })

  it('ao fim do foco registra a sessão, toca o som e vai para a pausa curta', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Iniciar' }))
    advance(25 * MINUTE)

    expect(screen.getByText('Foco concluído! Hora da pausa curta.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pausa curta' })).toHaveAttribute('aria-pressed', 'true')
    expect(time()).toBe('05:00')
    expect(screen.getByTestId('today-count')).toHaveTextContent('1')
    expect(screen.getByTestId('today-minutes')).toHaveTextContent('25')
    expect(within(screen.getByTestId('history')).getByText(/Foco · 25 min/)).toBeInTheDocument()
    expect(alerts.playBeep).toHaveBeenCalledTimes(1)
    expect(alerts.notify).toHaveBeenCalledWith('Foco concluído! Hora da pausa curta.')
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)).toHaveLength(1)

    // sem início automático, a pausa espera o usuário
    advance(MINUTE)
    expect(time()).toBe('05:00')
  })

  it('troca de modo pelos botões', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Pausa longa' }))
    expect(time()).toBe('15:00')
    await user.click(screen.getByRole('button', { name: 'Pausa curta' }))
    expect(time()).toBe('05:00')
  })

  it('depois de quatro focos sugere a pausa longa', async () => {
    const user = setup()
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: 'Pular' })) // foco -> pausa curta
      await user.click(screen.getByRole('button', { name: 'Pular' })) // pausa curta -> foco
    }
    expect(screen.getByText('Foco 4 de 4 até a pausa longa')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pular' }))
    expect(screen.getByRole('button', { name: 'Pausa longa' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('today-count')).toHaveTextContent('0')
  })

  it('valida as configurações antes de salvar', async () => {
    const user = setup()
    const focus = screen.getByLabelText('Foco (min)')
    await user.clear(focus)
    await user.type(focus, '0')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(focus).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Foco: use um número inteiro entre 1 e 90.')).toBeInTheDocument()
    expect(localStorage.getItem(SETTINGS_KEY)).toBeNull()
    expect(time()).toBe('25:00')
  })

  it('salva novas durações e atualiza o timer parado', async () => {
    const user = setup()
    const focus = screen.getByLabelText('Foco (min)')
    await user.clear(focus)
    await user.type(focus, '50')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(screen.getByText('Configurações salvas.')).toBeInTheDocument()
    expect(time()).toBe('50:00')
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!)).toMatchObject({ focus: 50 })
  })

  it('com início automático e sem som, emenda a pausa sem bipe', async () => {
    const user = setup()
    await user.click(screen.getByLabelText('Começar o próximo ciclo sozinho'))
    await user.click(screen.getByLabelText('Tocar um som quando o ciclo acabar'))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await user.click(screen.getByRole('button', { name: 'Iniciar' }))
    advance(26 * MINUTE)
    expect(time()).toBe('04:00')
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(alerts.playBeep).not.toHaveBeenCalled()
  })

  it('carrega o histórico salvo e permite limpar', async () => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        { mode: 'focus', minutes: 25, finishedAt: new Date(2026, 11, 7, 8, 30).toISOString() },
        { mode: 'focus', minutes: 25, finishedAt: new Date(2026, 11, 6, 20, 0).toISOString() },
      ]),
    )
    const user = setup()
    expect(screen.getByTestId('today-count')).toHaveTextContent('1')
    expect(within(screen.getByTestId('history')).getAllByRole('listitem')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Limpar histórico' }))
    expect(screen.queryByTestId('history')).not.toBeInTheDocument()
    expect(localStorage.getItem(HISTORY_KEY)).toBe('[]')
  })
})
