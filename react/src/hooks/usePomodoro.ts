import { useCallback, useEffect, useRef, useState } from 'react'
import { finishedMessage, notify, playBeep } from '../lib/alerts'
import {
  MODE_LABELS,
  addSession,
  applySettings,
  createTimer,
  formatTime,
  pause as pauseTimer,
  reset as resetTimer,
  skip as skipTimer,
  start as startTimer,
  switchMode,
  tick,
  todayFocus,
  type Mode,
  type Session,
  type Settings,
  type TimerState,
} from '../lib/pomodoro'
import { readHistory, readSettings, writeHistory, writeSettings } from '../lib/storage'

const TICK_MS = 250

export function usePomodoro() {
  const [settings, setSettings] = useState<Settings>(() => readSettings(localStorage))
  const [timer, setTimer] = useState<TimerState>(() => createTimer(settings))
  const [history, setHistory] = useState<Session[]>(() => readHistory(localStorage))
  const [message, setMessage] = useState<string | null>(null)
  // Recalculado quando o histórico muda (e não a cada render), para não depender do relógio no render.
  const [today, setToday] = useState(() => todayFocus(history, new Date()))

  // Refs para o setInterval sempre enxergar o valor mais novo sem ser recriado a cada tick.
  const timerRef = useRef(timer)
  const settingsRef = useRef(settings)
  const historyRef = useRef(history)

  const commit = useCallback((next: TimerState) => {
    timerRef.current = next
    setTimer(next)
  }, [])

  const finish = useCallback((session: Session, next: Mode) => {
    const updated = addSession(historyRef.current, session)
    historyRef.current = updated
    setHistory(updated)
    setToday(todayFocus(updated, new Date()))
    writeHistory(localStorage, updated)

    const text = finishedMessage(session.mode, next)
    setMessage(text)
    if (settingsRef.current.sound) playBeep()
    notify(text)
  }, [])

  useEffect(() => {
    if (timer.status !== 'running') return
    const id = window.setInterval(() => {
      const { state, finished } = tick(timerRef.current, Date.now(), settingsRef.current)
      commit(state)
      if (finished) finish(finished, state.mode)
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [timer.status, commit, finish])

  useEffect(() => {
    document.title = timer.status === 'idle' ? 'Pomodoro' : `${formatTime(timer.remainingMs)} · ${MODE_LABELS[timer.mode]}`
  }, [timer.status, timer.remainingMs, timer.mode])

  return {
    settings,
    timer,
    history,
    today,
    message,
    start: () => {
      setMessage(null)
      commit(startTimer(timerRef.current, Date.now()))
    },
    pause: () => commit(pauseTimer(timerRef.current, Date.now())),
    reset: () => commit(resetTimer(timerRef.current, settingsRef.current)),
    skip: () => {
      setMessage(null)
      commit(skipTimer(timerRef.current, settingsRef.current))
    },
    selectMode: (mode: Mode) => {
      setMessage(null)
      commit(switchMode(timerRef.current, mode, settingsRef.current))
    },
    saveSettings: (next: Settings) => {
      settingsRef.current = next
      setSettings(next)
      writeSettings(localStorage, next)
      commit(applySettings(timerRef.current, next))
    },
    clearHistory: () => {
      historyRef.current = []
      setHistory([])
      setToday({ count: 0, minutes: 0 })
      writeHistory(localStorage, [])
    },
  }
}
