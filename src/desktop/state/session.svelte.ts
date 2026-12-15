import { installReferences, syncReferences } from '../services/media'
import { installDesks, syncDesks, visit, submit } from '../services/workspace'
import { denied, installDelivery, reconcileDelivery } from '../services/delivery'
import { DesktopError } from '../services/sdk'
import type { DesktopSDK, Events } from '../types/sdk'
import type {
  Ask,
  Modal,
  Navigation,
  Page,
  Pending,
  Side,
  Snapshot,
  View,
} from '../types/workspace'
import type { Device, Intent } from '../types/device'
import type { Change, Proposal } from '../types/desk'

type Retry = () => void

export class Session {
  data = $state.raw<Snapshot | null>(null)
  device = $state.raw<Device>({})
  error = $state.raw<{ message: string; retry?: Retry } | null>(null)
  modal = $state.raw<Modal | null>(null)
  pending = $state.raw<Pending | null>(null)
  side = $state<Side | null>(null)
  sideSource = $state<string | null>(null)
  busy = $state(false)
  view = $state<View>('library')
  editing = $state(false)
  query = $state('')
  notice = $state<string | null>(null)
  deskId = $state<string | null>(null)
  draftId = $state<string | null>(null)
  reviewed = $state<string | null>(null)
  expanded = $state<string | null>(null)
  selection = $state.raw<string[]>([])
  arranging = $state(false)
  comparison = $state.raw<{ name: string; desk?: string | null } | null>(null)
  notificationsBlocked = $state(denied())
  banner = $state<number | null>(null)
  private narrowScreen = matchMedia('(max-width:1099px)')
  private wideScreen = matchMedia('(min-width:1240px)')
  private phoneScreen = matchMedia('(max-width:480px)')
  wide = $state(this.wideScreen.matches)
  phone = $state(this.phoneScreen.matches)
  compact = $state(this.narrowScreen.matches)

  // Host objects, resources and history never belong in device storage.
  readonly sdk: DesktopSDK
  // A newer refresh supersedes older reads. Only a reset invalidates writes.
  private generation = 0
  private sessionId = 0
  private signedOut = false
  private channelsBlocked = false
  private readonly lifetime = new AbortController()
  key = ''
  pages = new Map<string, Page>()
  opener: HTMLElement | null = null
  toast: ReturnType<typeof PanaToast.show> | null = null
  media: AbortController | null = null
  expiry?: number
  channelExpiry?: number
  due?: number
  audio?: AudioContext

  constructor(sdk: DesktopSDK) {
    this.sdk = sdk
  }

  connect() {
    const { signal } = this.lifetime
    const previous = history.scrollRestoration
    const {
      wideScreen: wide,
      phoneScreen: phone,
      narrowScreen: narrow,
      resize,
      refresh,
      sdk,
    } = this
    for (const breakpoint of [wide, phone, narrow])
      breakpoint.addEventListener('change', resize, { signal })
    window.addEventListener(
      'message',
      (event) => {
        if (event.source !== parent) return
        const { type, trick_id } = event.data || {}
        if (type === 'mano-access-ended' && trick_id === 'com.adolfo.channels') {
          void this.clearChannels()
          return
        }
        if (
          type === 'mano-logout' ||
          type === 'mano-auth-changed' ||
          (type === 'mano-access-ended' && (!trick_id || trick_id === sdk.id))
        ) {
          this.signedOut = type !== 'mano-auth-changed'
          this.reset()
          if (this.signedOut) this.displayError('This desktop is no longer available.')
          else refresh()
        }
        if (type === 'mano-trick-data-changed' && trick_id === sdk.id) refresh()
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!document.hidden) refresh()
      },
      { signal },
    )
    window.addEventListener('online', refresh, { signal })
    window.addEventListener(
      'offline',
      () => {
        this.reset()
        this.displayError('Your desktop is offline. Reconnect and try again.', refresh)
      },
      { signal },
    )
    const poll = setInterval(() => {
      if (!document.hidden && !this.busy) refresh()
    }, 10000)

    installReferences(this, signal)
    installDesks(this, signal)
    installDelivery(this, signal)
    void refresh()
    return () => {
      this.signedOut = true
      this.lifetime.abort()
      clearInterval(poll)
      history.scrollRestoration = previous
      this.reset()
      void this.audio?.close()
    }
  }

  visit(destination: Navigation) {
    visit(this, destination)
  }

  get configuring() {
    return this.view === 'library' || this.view === 'favorites'
  }

  // App renders feature screens only while a workspace is available.
  get workspace(): Snapshot {
    if (!this.data) throw new Error('Desktop workspace is unavailable')
    return this.data
  }

  desk(id = this.deskId) {
    return this.data?.desks.find((d) => !d.archived && d.id === id)
  }

  draft(id = this.draftId) {
    return this.data?.drafts.find((d): d is Proposal => d.id === id && d.status === 'ready')
  }

  edit(change: Change, intent?: Intent) {
    return submit(this, change, intent)
  }

  reference(ref: string) {
    return this.data?.refs.find((r) => r.id === ref && r.deadline > Date.now())
  }

  clearAccess() {
    clearTimeout(this.expiry)
    clearTimeout(this.channelExpiry)
    this.media?.abort()
    this.media = null
  }

  dismissToast = () => {
    if (!this.toast) return
    this.toast.el.inert = true
    this.toast.el.setAttribute('aria-hidden', 'true')
    this.toast.dismiss()
    this.toast = null
  }

  private reset() {
    this.generation++
    this.channelsBlocked = false
    this.sessionId++
    this.clearAccess()
    this.pages.clear()
    this.draftId = this.comparison = this.reviewed = null
    this.notice = this.deskId = this.expanded = null
    this.selection = []
    this.arranging = false
    PanaContextMenu.close()
    this.dismissToast()
    clearTimeout(this.due)
    this.banner = null
    this.data = null
    this.device = {}
    this.busy = false
    this.pending = this.modal = this.error = this.side = this.sideSource = this.opener = null
    this.query = ''
    this.editing = false
    this.view = 'library'
  }

  displayError = (message: string, retry?: Retry) => {
    this.error = { message, retry }
  }

  readDevice = (): Device => {
    try {
      const current = JSON.parse(localStorage.getItem(this.key) ?? 'null')
      return current && typeof current === 'object' && !Array.isArray(current) ? current : {}
    } catch {
      return {}
    }
  }

  store = (change: Device, retry?: Retry): boolean => {
    const next = { ...this.readDevice(), ...change }
    try {
      localStorage.setItem(this.key, JSON.stringify(next))
    } catch {
      this.displayError(
        'Could not save on this device.',
        retry ||
          (() => {
            if (this.store(change)) {
              this.error = null
            }
          }),
      )
      return false
    }
    this.device = next
    return true
  }

  refresh = async () => {
    if (this.signedOut) return
    const cycle = ++this.generation
    let data
    try {
      data = await this.sdk.query('workspace')
    } catch {
      if (cycle !== this.generation) return
      this.reset()
      this.displayError('Your desktop is offline. Reconnect and try again.', this.refresh)
      return
    }
    if (cycle !== this.generation) return
    if (!data?.ok || !data.scope) {
      this.reset()
      this.displayError((!data?.ok && data?.error) || 'Desktop is unavailable.', this.refresh)
      return
    }
    const first = this.data?.scope !== data.scope
    if (first) {
      if (this.data) this.reset()
      this.key = 'pana-desktop:' + this.sdk.id + ':' + data.scope
      this.device = this.readDevice()
    }
    const snapshot = syncReferences(this, data)
    clearTimeout(this.channelExpiry)
    const preview = snapshot.channels
    if (document.hidden || this.channelsBlocked) snapshot.channels = null
    else if (preview?.expires) {
      this.channelExpiry = setTimeout(() => {
        if (!this.data || this.data.channels !== preview) return
        this.data = { ...this.data, channels: null }
        void this.refresh()
      }, Math.max(0, preview.expires - data.serverTime) * 1000)
    }
    this.data = snapshot
    if (this.pending?.sync && data.synced !== this.pending.before) this.pending = null
    if (this.pending?.request) {
      const status = data.requests[this.pending.request]
      if (status && status !== 'pending') this.pending = { ...this.pending, status }
    }
    await syncDesks(this, first)
    if (this.data === snapshot) return reconcileDelivery(this)
  }

  perform = async (
    work: (active: () => boolean) => Promise<unknown>,
    retry: Retry = () => this.perform(work),
  ) => {
    if (this.busy || !this.data) return
    const startedIn = this.sessionId
    const active = () => startedIn === this.sessionId
    this.busy = true
    this.error = null
    try {
      await work(active)
    } catch (error) {
      if (active())
        this.displayError(
          error instanceof DesktopError ? error.message : 'Could not connect to Pana. Try again.',
          retry,
        )
    } finally {
      if (active()) {
        this.busy = false
      }
    }
  }

  send = async <K extends keyof Events>(name: K, payload: Events[K][0]): Promise<Events[K][1]> => {
    const result = await this.sdk.sendEvent(name, payload)
    if (!result?.ok) {
      throw new DesktopError(result?.error || 'Could not save the change.')
    }
    return result
  }

  // Only the host can switch tricks and establish the target's session.
  // Older SDKs have no openTrick. Never turn a launch into an implicit chat request.
  launch = (id: string) => {
    if (this.busy || !this.data) return
    this.dismissToast()
    const offerCard = () => this.show({ type: 'launch', id })
    // The installed-trick SDK cannot address a shared trick by share ID.
    if (this.sharedChannels(id)) return offerCard()
    if (!this.app(id)) return
    if (typeof this.sdk.openTrick !== 'function') return offerCard()
    this.perform(
      async (active) => {
        try {
          await this.sdk.openTrick!(id)
        } catch (error) {
          if (!active()) return
          if (!error || typeof error !== 'object' || !('code' in error)) throw error
          if (error.code === 'unsupported') return offerCard()
          if (error.code === 'unavailable' || error.code === 'denied') {
            if (id === 'com.adolfo.channels') await this.clearChannels()
            else await this.refresh()
            if (active()) this.displayError('This trick is unavailable.')
            return
          }
          throw error
        }
      },
      () => this.launch(id),
    )
  }

  ask = (options: Ask) => {
    this.dismissToast()
    const { sync, id, references } = options
    const origin = options.origin || (document.activeElement as HTMLElement | null)
    if (this.modal) this.show(null)
    const request = crypto.randomUUID()
    this.perform(
      async (active) => {
        let text
        if (references) {
          text = `In Pana Desktop (${this.sdk.id}), help me choose existing Notepad paths and uploads for my desk. Ask which ones if unclear. Verify current owner access, then send only those references with supply_references. No links, copied files or excerpts.`
        } else if (sync) {
          text = `Update my Pana Desktop (${this.sdk.id}) library. Check my installed, launchable tricks now and use sync_library with their IDs, names and Hugeicons in launcher order. Do not reorder, install or remove anything.`
        } else {
          let result
          try {
            result = await this.send('request_open', { request, id })
          } catch (error) {
            if (error instanceof DesktopError && active()) await this.refresh()
            throw error
          }
          if (!active()) return
          if (result.status !== 'pending') return this.refresh()
          text = `In Pana Desktop (${this.sdk.id}), resolve_request ${request}. Verify current access. Reply with one card to open that exact target, then call card_result for ${request} with status ready, unavailable or failed. Never guess a destination or install anything.`
        }
        this.pending = {
          ...options,
          origin,
          request: sync || references ? null : request,
          before: references ? this.workspace.refSync : this.workspace.synced,
          status: 'pending',
          since: Date.now(),
        }
        try {
          await this.sdk.notify(text, { showChat: true })
        } catch (error) {
          if (active()) this.pending = null
          throw error
        }
      },
      () => this.ask(options),
    )
  }

  private resize = () => {
    // A sheet reports dismissal after its exit animation. Don't replace it
    // with a fresh preferences dialog or sidebar while it is sliding away.
    if (this.side && !this.modal && document.querySelector('.pana-bottom-sheet[data-closing]'))
      this.openSide(null)
    this.update({
      wide: this.wideScreen.matches,
      phone: this.phoneScreen.matches,
      compact: this.narrowScreen.matches,
    })
  }

  update(
    change: Partial<
      Pick<
        Session,
        | 'pending'
        | 'modal'
        | 'error'
        | 'side'
        | 'sideSource'
        | 'wide'
        | 'phone'
        | 'compact'
        | 'query'
        | 'editing'
        | 'comparison'
        | 'reviewed'
        | 'notice'
        | 'view'
        | 'expanded'
        | 'selection'
        | 'arranging'
        | 'banner'
      >
    >,
  ) {
    Object.assign(this, change)
  }

  openSide(side: Side | null, sideSource: string | null = null) {
    if (side && !this.side) this.opener = document.activeElement as HTMLElement | null
    const opener = this.opener
    this.update({ side, sideSource, modal: null, error: null })
    if (side)
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>('.inbox-panel,dialog[open] .panel-content')
        if (el) {
          el.parentElement!.scrollTop = 0
          el.scrollTop = 0
          el.focus?.({ preventScroll: true })
        }
      })
    else if (opener?.isConnected) opener.focus({ preventScroll: true })
  }

  saveEvent<K extends keyof Events>(name: K, payload: Events[K][0]) {
    return this.perform(async (active) => {
      await this.send(name, payload)
      if (active()) await this.refresh()
    })
  }

  show(modal: Modal | null) {
    if (modal && !this.modal) this.opener = document.activeElement as HTMLElement | null
    this.update({ modal, error: null })
  }

  app(id: string | null) {
    return this.data?.library.find((item) => item.id === id)
  }

  sharedChannels(id: string) {
    return id.startsWith('s:') && this.data?.channels?.target === id
  }

  private async clearChannels() {
    if (!this.data) return
    const session = this.sessionId
    this.channelsBlocked = true
    clearTimeout(this.channelExpiry)
    this.data = { ...this.data, channels: null }
    try {
      await this.send('clear_channels', {})
      if (session === this.sessionId) {
        // Discard pre-clear reads, then restore the local launch target if still installed.
        this.channelsBlocked = false
        await this.refresh()
      }
    } catch {
      // Keep previews hidden if the owner store could not be reached.
    }
  }
}
