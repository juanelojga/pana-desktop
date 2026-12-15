<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Tool from '../../components/Tool.svelte'
  import Launch from './Launch.svelte'
  import { onMount } from 'svelte'
  import type { Session } from '../../state/session.svelte'

  let { m, ids }: { m: Session; ids: string[] } = $props()
  let root = $state<HTMLElement>()
  onMount(() => {
    const el = root
    if (!el) return
    PanaOverflowList.attach(el)
    // OverflowList re-appends the indicator while measuring. Browsers drop
    // keyboard focus on detach, even if the element ends up in the same spot.
    const more = el.querySelector<HTMLElement>('[data-overflow-indicator]')!
    let focused = false
    const track = () => {
      focused = true
    }
    const leave = (e: FocusEvent) => {
      if (e.relatedTarget) focused = false
      else
        setTimeout(() => {
          focused = document.activeElement === more
        }, 0)
    }
    const edits = new MutationObserver((records) => {
      if (!focused || !el.isConnected || document.activeElement !== document.body) return
      if (records.some((r) => Array.from(r.removedNodes).includes(more))) {
        const target = more.hidden ? (el.nextElementSibling as HTMLElement) : more
        target.focus({ preventScroll: true })
      }
    })
    edits.observe(el, { childList: true })
    more.addEventListener('focus', track)
    more.addEventListener('blur', leave)
    return () => {
      edits.disconnect()
      more.removeEventListener('focus', track)
      more.removeEventListener('blur', leave)
    }
  })
  const manage = (e: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    e.currentTarget.focus({ preventScroll: true })
    m.show({ type: 'favorites' })
  }
</script>

<nav class="dock" aria-label="Favorites">
  {#if ids.length}
    <div bind:this={root} class="pana-overflow-list">
      {#each ids as id (id)}
        <Launch {m} {id} compact />
      {/each}
      <Button variant="ghost" data-overflow-indicator data-label={'More ({n})'} onclick={manage} />
    </div>
  {:else}
    <Button
      variant="ghost"
      icon="grid-view"
      onclick={() => {
        m.visit({ view: 'library' })
        document.getElementById('all-tricks')?.focus()
      }}
    >
      All tricks
    </Button>
  {/if}
  <Tool label="Manage favorites" icon="star" onclick={manage} />
</nav>
