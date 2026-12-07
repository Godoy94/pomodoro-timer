import { MODE_LABELS, formatClock, pomodorosLabel, type Session } from '../lib/pomodoro'

interface Props {
  history: Session[]
  today: { count: number; minutes: number }
  onClear: () => void
}

export function HistoryPanel({ history, today, onClear }: Props) {
  const recent = history.slice(0, 8)

  return (
    <section aria-labelledby="titulo-historico" className="flex flex-col gap-4 rounded-2xl bg-white p-5 text-slate-800 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-historico" className="text-lg font-bold">Hoje</h2>
        {history.length > 0 && (
          <button type="button" onClick={onClear} className="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
            Limpar histórico
          </button>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-rose-50 p-3">
          <dt className="text-xs text-rose-700">Pomodoros</dt>
          <dd className="text-2xl font-bold text-rose-900" data-testid="today-count">{today.count}</dd>
        </div>
        <div className="rounded-xl bg-rose-50 p-3">
          <dt className="text-xs text-rose-700">Minutos de foco</dt>
          <dd className="text-2xl font-bold text-rose-900" data-testid="today-minutes">{today.minutes}</dd>
        </div>
      </dl>
      <p className="sr-only">{pomodorosLabel(today.count)} hoje</p>
      {recent.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhuma sessão concluída ainda. A primeira é a mais difícil. 💪</p>
      ) : (
        <ul className="flex flex-col divide-y divide-slate-100 text-sm" aria-label="Sessões recentes" data-testid="history">
          {recent.map((session, index) => (
            <li key={`${session.finishedAt}-${index}`} className="flex items-center justify-between py-2">
              <span className="flex items-center gap-2">
                <span aria-hidden="true">{session.mode === 'focus' ? '🍅' : '☕'}</span>
                {MODE_LABELS[session.mode]} · {session.minutes} min
              </span>
              <span className="text-slate-500">{formatClock(session.finishedAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
