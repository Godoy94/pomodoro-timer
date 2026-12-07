import { MODE_LABELS, formatTime, type Mode } from '../lib/pomodoro'

const RADIUS = 120
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function TimerDial({ remainingMs, progress, mode }: { remainingMs: number; progress: number; mode: Mode }) {
  const time = formatTime(remainingMs)
  return (
    <div className="relative mx-auto aspect-square w-full max-w-72">
      <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="140" cy="140" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="14" className="text-white/15" />
        <circle
          cx="140"
          cy="140"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          className="text-white transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span role="timer" aria-label={`Tempo restante: ${time}`} data-testid="time" className="font-mono text-6xl font-bold tabular-nums sm:text-7xl">
          {time}
        </span>
        <span className="mt-1 text-sm font-medium uppercase tracking-widest text-white/80">{MODE_LABELS[mode]}</span>
      </div>
    </div>
  )
}
