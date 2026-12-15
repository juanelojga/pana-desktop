<script lang="ts">
  import { onMount } from 'svelte'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const current = $derived(m.view === 'home' ? 'home' : 'library')
  let root: HTMLElement
  onMount(() => {
    const el = root
    PanaTabs.attach(el)
    const change = (e: Event) => {
      if (!(e instanceof CustomEvent)) return
      const view = e.detail.value
      if (view !== 'home' && view !== 'library') return
      m.visit({ view })
      if (!!m.device.startOnHome !== (view === 'home')) m.store({ startOnHome: view === 'home' })
    }
    el.addEventListener('pana-change', change)
    return () => el.removeEventListener('pana-change', change)
  })
</script>

<nav
  class={m.phone ? 'pana-tabs' : 'pana-tabs pana-tabs--lg'}
  aria-label="Desktop views"
  bind:this={root}
>
  <div class="pana-tabs__strip">
    {#each [['home', 'Home'], ['library', 'Configuration']] as [id, label] (id)}
      <button
        type="button"
        class="pana-tab"
        data-value={id}
        aria-current={id === current ? 'true' : undefined}
      >
        <span class="pana-tab__label" data-label={label}>
          {label}
        </span>
      </button>
    {/each}
  </div>
</nav>
