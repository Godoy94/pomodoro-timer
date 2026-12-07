import { Component, OnInit, WritableSignal, input, output, signal } from '@angular/core';
import { LIMITS, NumericSetting, Settings, validateSettings } from '../pomodoro/pomodoro';

type Draft = Record<NumericSetting, string>;

@Component({
  selector: 'app-settings-form',
  template: `
    <form (submit)="save($event)" novalidate aria-labelledby="titulo-config" class="flex flex-col gap-4 rounded-2xl bg-white p-5 text-slate-800 shadow-sm">
      <h2 id="titulo-config" class="text-lg font-bold">Configurações</h2>
      <div class="grid grid-cols-2 gap-3">
        @for (field of fields; track field.key) {
          <div>
            <label [for]="'config-' + field.key" class="mb-1 block text-sm font-medium text-slate-600">{{ field.label }} ({{ field.suffix }})</label>
            <input
              [id]="'config-' + field.key"
              type="number"
              inputmode="numeric"
              [min]="limits[field.key].min"
              [max]="limits[field.key].max"
              [value]="draft()[field.key]"
              [attr.aria-invalid]="!!errors()[field.key]"
              [attr.aria-describedby]="errors()[field.key] ? 'erro-' + field.key : null"
              (input)="setField(field.key, $event)"
              class="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-rose-400 focus:outline-none focus:ring-4 focus:ring-rose-200 aria-[invalid=true]:border-red-500"
            />
            @if (errors()[field.key]; as error) {
              <p [id]="'erro-' + field.key" class="mt-1 text-xs text-red-700">{{ error }}</p>
            }
          </div>
        }
      </div>
      <label class="flex items-center gap-3 text-sm">
        <input type="checkbox" [checked]="autoStart()" (change)="setCheck(autoStart, $event)" class="h-4 w-4 accent-rose-600" />
        Começar o próximo ciclo sozinho
      </label>
      <label class="flex items-center gap-3 text-sm">
        <input type="checkbox" [checked]="sound()" (change)="setCheck(sound, $event)" class="h-4 w-4 accent-rose-600" />
        Tocar um som quando o ciclo acabar
      </label>
      <div class="flex items-center gap-3">
        <button type="submit" class="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">Salvar</button>
        @if (saved()) {
          <span role="status" class="text-sm text-emerald-700">Configurações salvas.</span>
        }
      </div>
    </form>
  `,
})
export class SettingsForm implements OnInit {
  readonly settings = input.required<Settings>();
  readonly saveSettings = output<Settings>();

  protected readonly limits = LIMITS;
  protected readonly fields: { key: NumericSetting; label: string; suffix: string }[] = [
    { key: 'focus', label: 'Foco', suffix: 'min' },
    { key: 'short', label: 'Pausa curta', suffix: 'min' },
    { key: 'long', label: 'Pausa longa', suffix: 'min' },
    { key: 'longEvery', label: 'Pausa longa a cada', suffix: 'focos' },
  ];

  protected readonly draft = signal<Draft>({ focus: '', short: '', long: '', longEvery: '' });
  protected readonly autoStart = signal(false);
  protected readonly sound = signal(true);
  protected readonly errors = signal<Partial<Record<NumericSetting, string>>>({});
  protected readonly saved = signal(false);

  ngOnInit(): void {
    const s = this.settings();
    this.draft.set({ focus: String(s.focus), short: String(s.short), long: String(s.long), longEvery: String(s.longEvery) });
    this.autoStart.set(s.autoStart);
    this.sound.set(s.sound);
  }

  protected setField(key: NumericSetting, event: Event): void {
    this.saved.set(false);
    const value = (event.target as HTMLInputElement).value;
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  protected setCheck(target: WritableSignal<boolean>, event: Event): void {
    this.saved.set(false);
    target.set((event.target as HTMLInputElement).checked);
  }

  protected save(event: Event): void {
    event.preventDefault();
    const d = this.draft();
    const values = { focus: Number(d.focus), short: Number(d.short), long: Number(d.long), longEvery: Number(d.longEvery) };
    const found = validateSettings(values);
    this.errors.set(found);
    if (Object.keys(found).length > 0) {
      this.saved.set(false);
      return;
    }
    this.saveSettings.emit({ ...values, autoStart: this.autoStart(), sound: this.sound() });
    this.saved.set(true);
  }
}
