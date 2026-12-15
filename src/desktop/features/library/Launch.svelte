<script lang="ts">
  import { contextProps } from '../../components/ui'
  import Emblem from './Emblem.svelte'
  import TrickIcon from './TrickIcon.svelte'
  import { appActions } from './library'
  import { trickArt } from './trick-art'
  import type { Session } from '../../state/session.svelte'
  import type { MenuItem } from '../../types/workspace'

  let {
    m,
    id,
    compact = false,
    placement,
    actions,
    art,
  }: {
    m: Session
    id: string
    compact?: boolean
    placement?: string
    actions?: MenuItem[]
    art?: ReturnType<typeof trickArt>
  } = $props()
  const app = $derived(m.app(id))
  const name = $derived(app?.name || 'Unavailable')
  const artwork = $derived(art || (app && trickArt(app)))
</script>

<button
  type="button"
  class={compact ? 'launch compact' : 'launch'}
  data-app={id}
  data-placement={placement}
  aria-label={app ? 'Open ' + name : name}
  disabled={!app}
  aria-disabled={app ? m.busy : undefined}
  aria-current={app && m.pending?.id === id ? 'true' : undefined}
  {...contextProps(actions || appActions(m, id))}
  onclick={() => m.launch(id)}
>
  {#if artwork}
    <span
      class={compact || art ? 'trick-mark' : 'trick-mark shortcut-art'}
      aria-hidden="true"
      style:--tile-tint={artwork.style['--tile-tint']}
      style:--tile-ink={artwork.style['--tile-ink']}
    >
      <TrickIcon art={artwork} {name} />
    </span>
  {:else}
    <Emblem {app} />
  {/if}
  <span class="app-label" title={name}>
    {name}
  </span>
</button>
