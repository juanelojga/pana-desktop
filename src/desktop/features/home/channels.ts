import type { Session } from '../../state/session.svelte'
import type { ChannelMessage } from '../../types/workspace'
import { clock } from './home'

const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

export function timestamp(sent: number) {
  const when = new Date(sent * 1000)
  return when.toDateString() === new Date().toDateString() ? clock.format(when) : date.format(when)
}

export function context(message: ChannelMessage, short: boolean) {
  if (message.kind === 'dm') return short ? 'DM' : 'Direct message'
  const channel = '#' + message.channel.replace(/^#/, '')
  if (message.kind === 'reply') return (short ? '↳ ' : 'Reply in ') + channel
  return channel
}

// Only an explicit refresh can ask Pana for previews. Never include message text in chat.
export function requestChannels(m: Session) {
  return m.perform(async (active) => {
    const request = crypto.randomUUID()
    await m.send('request_channels', { request })
    if (!active()) return
    await m.refresh()
    if (!active()) return
    await m.sdk.notify(
      `In Pana Desktop (${m.sdk.id}), refresh my Channels widget for request ${request}. ` +
        'Verify my access to com.adolfo.channels, including shared tricks. Follow the Desktop ' +
        'supply_channels instructions for read-only previews of DMs, mentions and replies to me. ' +
        'Never mark anything read, quote messages in chat, send replies or schedule a routine.',
      { showChat: true },
    )
  })
}
