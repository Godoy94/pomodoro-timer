import { Component, computed, input } from '@angular/core';
import { MODE_LABELS, Mode, formatTime } from '../pomodoro/pomodoro';

const RADIUS = 120;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

@Component({
  selector: 'app-timer-dial',
  template: `
    <div class="relative mx-auto aspect-square w-full max-w-72">
      <svg viewBox="0 0 280 280" class="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="140" cy="140" [attr.r]="radius" fill="none" stroke="currentColor" stroke-width="14" class="text-white/15" />
        <circle
          cx="140"
          cy="140"
          [attr.r]="radius"
          fill="none"
          stroke="currentColor"
          stroke-width="14"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="circumference * (1 - progress())"
          class="text-white transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <span role="timer" [attr.aria-label]="'Tempo restante: ' + time()" data-testid="time" class="font-mono text-6xl font-bold tabular-nums sm:text-7xl">{{ time() }}</span>
        <span class="mt-1 text-sm font-medium uppercase tracking-widest text-white/80">{{ labels[mode()] }}</span>
      </div>
    </div>
  `,
})
export class TimerDial {
  readonly remainingMs = input.required<number>();
  readonly progress = input.required<number>();
  readonly mode = input.required<Mode>();

  protected readonly radius = RADIUS;
  protected readonly circumference = CIRCUMFERENCE;
  protected readonly labels = MODE_LABELS;
  protected readonly time = computed(() => formatTime(this.remainingMs()));
}
