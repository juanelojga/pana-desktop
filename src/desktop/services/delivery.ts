import type { Session } from '../state/session.svelte'
import type { Alert } from '../types/workspace'
import type { Device } from '../types/device'

// Delivery is local to the open Desktop. Never ask for OS permission or push.
const MINUTE = 60000
export const defaultHours = { quietStart: '22:00', quietEnd: '07:00' }

export function denied() {
  try {
    return window.Notification?.permission === 'denied'
  } catch {
    return true
  }
}

function quiet(device: Device) {
  if (!device.quiet) return false
  const now = new Date()
  const time = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
  const { quietStart: start, quietEnd: end } = { ...defaultHours, ...device }
  return start < end ? time >= start && time < end : time >= start || time < end
}

function allowed(m: Session, item: Alert | undefined) {
  return (
    item?.source &&
    !item.reply &&
    !item.read &&
    !item.resolved &&
    item.priority &&
    !document.hidden &&
    m.device.banners &&
    !denied() &&
    !quiet(m.device) &&
    m.workspace.rules.some(
      (rule) =>
        rule.source === item.source && rule.category === item.category && rule.mode === 'priority',
    )
  )
}

function chime(m: Session) {
  if (!m.device.sound) return
  try {
    const ctx = (m.audio ??= new AudioContext())
    if (ctx.state !== 'running') return
    const sound = ctx.createOscillator()
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3)
    sound.frequency.value = 660
    sound.connect(gain).connect(ctx.destination)
    sound.start()
    sound.stop(ctx.currentTime + 0.32)
  } catch {
    /* Audio is optional. Preserve the banner and inbox. */
  }
}

export function changeDelivery(m: Session, change: Device) {
  if (change.sound) {
    try {
      m.audio ??= new AudioContext()
      m.audio.resume().catch(() => {})
    } catch {
      /* Remain silent on devices without Web Audio. */
    }
  }
  if ('banners' in change) Object.assign(change, { through: m.workspace.cursor, snoozed: {} })
  if (!m.store(change)) return
  if (
    !allowed(
      m,
      m.workspace.inbox.find((i) => i.id === m.banner),
    )
  )
    m.banner = null
  m.update({ error: null })
  schedule(m)
}

export function dismiss(m: Session, snooze = false) {
  const id = m.banner
  if (snooze && id != null) {
    if (!m.store({ snoozed: { ...m.device.snoozed, [id]: Date.now() + 10 * MINUTE } })) return
    schedule(m)
  }
  m.update({ banner: null })
}

function schedule(m: Session) {
  clearTimeout(m.due)
  if (!m.device.banners) return
  const next = Math.min(...Object.values(m.device.snoozed || {}))
  if (Number.isFinite(next) && !document.hidden)
    m.due = setTimeout(() => m.refresh(), Math.max(0, next - Date.now()))
}

export function installDelivery(m: Session, signal: AbortSignal) {
  window.addEventListener(
    'storage',
    (e) => {
      if (m.data && e.key === m.key) {
        m.device = m.readDevice()
        if (
          !allowed(
            m,
            m.workspace.inbox.find((i) => i.id === m.banner),
          )
        )
          m.banner = null
        schedule(m)
      }
    },
    { signal },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        clearTimeout(m.due)
        m.update({ banner: null })
      }
    },
    { signal },
  )
  navigator.permissions
    ?.query({ name: 'notifications' })
    .then((permission) => {
      if (signal.aborted) return
      permission.addEventListener(
        'change',
        () => {
          m.notificationsBlocked = denied()
          if (m.notificationsBlocked) m.banner = null
          m.refresh()
        },
        { signal },
      )
    })
    .catch(() => {})
}

// Always run against a fresh owner snapshot, including after resume or restart.
// Consume even suppressed deliveries. Quiet hours must never cause a later burst.
export function reconcileDelivery(m: Session) {
  m.notificationsBlocked = denied()
  const data = m.workspace
  const process = () => {
    if (data !== m.data || document.hidden) return
    m.device = m.readDevice()
    const d = m.device
    if (
      !allowed(
        m,
        data.inbox.find((i) => i.id === m.banner),
      )
    )
      m.banner = null
    if (!d.banners) {
      return
    }
    const snoozed = { ...d.snoozed }
    const due = new Set()
    const now = Date.now()
    let changed = false
    for (const [key, at] of Object.entries(snoozed)) {
      const item = data.inbox.find((i) => i.id === Number(key))
      if (!item?.source || item.read || item.resolved || at <= now) {
        delete snoozed[key]
        changed = true
        if (at <= now && now - at < 10 * MINUTE) due.add(Number(key))
      }
    }
    const through = d.through ?? data.cursor
    const item = data.inbox.find((i) => (due.has(i.id) || i.id > through) && allowed(m, i))
    if (changed || data.cursor > through) {
      if (!m.store({ through: Math.max(through, data.cursor), snoozed })) return
      if (item && !m.banner && !m.modal && !m.side) {
        m.banner = item.id
        chime(m)
      }
    }
    schedule(m)
  }
  if (!m.device.banners) {
    m.banner = null
    return
  }
  if (navigator.locks)
    return navigator.locks.request(m.key + ':delivery', process).catch(() => {
      m.banner = null
    })
  else process()
}
