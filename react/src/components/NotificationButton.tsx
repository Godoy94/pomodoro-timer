import { useState } from 'react'
import { notificationsSupported } from '../lib/alerts'

export function NotificationButton() {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    notificationsSupported() ? Notification.permission : 'unsupported',
  )

  if (permission === 'unsupported') return null
  if (permission === 'granted') return <p className="text-sm text-white/80">🔔 Notificações ativadas</p>
  if (permission === 'denied') return <p className="text-sm text-white/80">🔕 Notificações bloqueadas no navegador</p>

  return (
    <button
      type="button"
      onClick={async () => setPermission(await Notification.requestPermission())}
      className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
    >
      🔔 Ativar notificações
    </button>
  )
}
