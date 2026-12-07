import { useState, type FormEvent } from 'react'
import { LIMITS, validateSettings, type NumericSetting, type Settings } from '../lib/pomodoro'

const fields: { key: NumericSetting; label: string; suffix: string }[] = [
  { key: 'focus', label: 'Foco', suffix: 'min' },
  { key: 'short', label: 'Pausa curta', suffix: 'min' },
  { key: 'long', label: 'Pausa longa', suffix: 'min' },
  { key: 'longEvery', label: 'Pausa longa a cada', suffix: 'focos' },
]

type Draft = Record<NumericSetting, string>

function toDraft(settings: Settings): Draft {
  return { focus: String(settings.focus), short: String(settings.short), long: String(settings.long), longEvery: String(settings.longEvery) }
}

export function SettingsForm({ settings, onSave }: { settings: Settings; onSave: (settings: Settings) => void }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings))
  const [autoStart, setAutoStart] = useState(settings.autoStart)
  const [sound, setSound] = useState(settings.sound)
  const [errors, setErrors] = useState<Partial<Record<NumericSetting, string>>>({})
  const [saved, setSaved] = useState(false)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const values = {
      focus: Number(draft.focus),
      short: Number(draft.short),
      long: Number(draft.long),
      longEvery: Number(draft.longEvery),
    }
    const found = validateSettings(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setSaved(false)
      return
    }
    onSave({ ...values, autoStart, sound })
    setSaved(true)
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="titulo-config" className="flex flex-col gap-4 rounded-2xl bg-white p-5 text-slate-800 shadow-sm">
      <h2 id="titulo-config" className="text-lg font-bold">Configurações</h2>
      <div className="grid grid-cols-2 gap-3">
        {fields.map(({ key, label, suffix }) => (
          <div key={key}>
            <label htmlFor={`config-${key}`} className="mb-1 block text-sm font-medium text-slate-600">{label} ({suffix})</label>
            <input
              id={`config-${key}`}
              type="number"
              inputMode="numeric"
              min={LIMITS[key].min}
              max={LIMITS[key].max}
              value={draft[key]}
              aria-invalid={Boolean(errors[key])}
              aria-describedby={errors[key] ? `erro-${key}` : undefined}
              onChange={(e) => {
                setSaved(false)
                setDraft({ ...draft, [key]: e.target.value })
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-rose-400 focus:outline-none focus:ring-4 focus:ring-rose-200 aria-[invalid=true]:border-red-500"
            />
            {errors[key] && <p id={`erro-${key}`} className="mt-1 text-xs text-red-700">{errors[key]}</p>}
          </div>
        ))}
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={autoStart} onChange={(e) => { setSaved(false); setAutoStart(e.target.checked) }} className="h-4 w-4 accent-rose-600" />
        Começar o próximo ciclo sozinho
      </label>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={sound} onChange={(e) => { setSaved(false); setSound(e.target.checked) }} className="h-4 w-4 accent-rose-600" />
        Tocar um som quando o ciclo acabar
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
          Salvar
        </button>
        {saved && <span role="status" className="text-sm text-emerald-700">Configurações salvas.</span>}
      </div>
    </form>
  )
}
