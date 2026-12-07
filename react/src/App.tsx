import { HistoryPanel } from './components/HistoryPanel'
import { NotificationButton } from './components/NotificationButton'
import { SettingsForm } from './components/SettingsForm'
import { TimerDial } from './components/TimerDial'
import { usePomodoro } from './hooks/usePomodoro'
import { MODES, MODE_LABELS, progress, type Mode } from './lib/pomodoro'

const backgrounds: Record<Mode, string> = {
  focus: 'from-rose-500 to-red-700',
  short: 'from-teal-500 to-emerald-700',
  long: 'from-sky-500 to-indigo-700',
}

export default function App() {
  const pomodoro = usePomodoro()
  const { timer, settings } = pomodoro
  const running = timer.status === 'running'

  return (
    <div className={`min-h-screen bg-gradient-to-br ${backgrounds[timer.mode]} px-4 py-10 text-white transition-colors duration-700`}>
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-white/70">Versão React</p>
            <h1 className="text-4xl font-bold">Pomodoro 🍅</h1>
          </div>
          <NotificationButton />
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
          <main className="flex flex-col gap-6 rounded-3xl bg-white/10 p-6 shadow-xl backdrop-blur sm:p-8">
            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Tipo de ciclo">
              {MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={timer.mode === mode}
                  onClick={() => pomodoro.selectMode(mode)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50 ${
                    timer.mode === mode ? 'bg-white text-slate-900 shadow' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  {MODE_LABELS[mode]}
                </button>
              ))}
            </div>

            <TimerDial remainingMs={timer.remainingMs} progress={progress(timer, settings)} mode={timer.mode} />

            <p className="text-center text-sm text-white/80">
              {timer.mode === 'focus'
                ? `Foco ${(timer.completedFocus % settings.longEvery) + 1} de ${settings.longEvery} até a pausa longa`
                : 'Levanta, toma uma água e respira.'}
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={running ? pomodoro.pause : pomodoro.start}
                className="min-w-36 rounded-2xl bg-white px-8 py-3 text-lg font-bold text-slate-900 shadow-lg transition hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                {running ? 'Pausar' : timer.status === 'paused' ? 'Continuar' : 'Iniciar'}
              </button>
              <button
                type="button"
                onClick={pomodoro.reset}
                className="rounded-2xl bg-white/15 px-5 py-3 font-semibold hover:bg-white/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
              >
                Reiniciar
              </button>
              <button
                type="button"
                onClick={pomodoro.skip}
                className="rounded-2xl bg-white/15 px-5 py-3 font-semibold hover:bg-white/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
              >
                Pular
              </button>
            </div>

            <div aria-live="polite" className="min-h-6 text-center font-medium">
              {pomodoro.message && <p role="status">{pomodoro.message}</p>}
            </div>
          </main>

          <div className="flex flex-col gap-6">
            <HistoryPanel history={pomodoro.history} today={pomodoro.today} onClear={pomodoro.clearHistory} />
            <SettingsForm settings={settings} onSave={pomodoro.saveSettings} />
          </div>
        </div>
      </div>
    </div>
  )
}
