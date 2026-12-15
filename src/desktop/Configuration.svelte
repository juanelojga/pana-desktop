<script lang="ts">
  import { onMount } from 'svelte'
  import type { Session } from './state/session.svelte'
  import Library from './features/library/Library.svelte'
  import Empty from './components/Empty.svelte'
  import PinList from './features/library/PinList.svelte'
  import { pins } from './features/library/library'

  let { m }: { m: Session } = $props()
  const sections = [['library', 'All tricks'], ['favorites', 'Favorites']] as const
  const count = $derived(pins(m).length)
  let root: HTMLElement

  onMount(() => {
    const el = root
    PanaTabs.attach(el)
    const change = (event: Event) => {
      if (!(event instanceof CustomEvent)) return
      const view = event.detail.value
      if (view === m.view || (view !== 'library' && view !== 'favorites')) return
      // Leave focus on the tab so arrow keys can continue switching sections.
      m.visit({ view, keepFocus: true })
    }
    el.addEventListener('pana-change', change)
    return () => el.removeEventListener('pana-change', change)
  })
</script>

<div class="configuration" hidden={!m.configuring}>
  <div class="pana-tabs pana-tabs--sm" bind:this={root}>
    <div class="pana-tabs__strip" role="tablist" aria-label="Configuration sections">
      {#each sections as [id, label] (id)}
        <button
          type="button"
          class="pana-tab"
          role="tab"
          id={'tab-' + id}
          data-value={id}
          aria-selected={m.view === id}
          aria-controls={'panel-' + id}
          tabindex={m.view === id ? 0 : -1}
        >
          <span class="pana-tab__label" data-label={label}>{label}</span>
        </button>
      {/each}
    </div>
  </div>

  <div role="tabpanel" id="panel-library" aria-labelledby="tab-library" hidden={m.view !== 'library'}>
    {#if m.view === 'library'}
      <Library {m} />
    {/if}
  </div>
  <div
    role="tabpanel"
    id="panel-favorites"
    aria-labelledby="tab-favorites"
    hidden={m.view !== 'favorites'}
  >
    {#if m.view === 'favorites'}
      <section class="favorite-settings">
        <div class="library-title">
          <h1 tabindex="-1">Favorites</h1>
          {#if count}
            <span>{count} pinned</span>
          {/if}
        </div>
        {#if count}
          <p class="quiet">Change the order of shortcuts on your Home screen.</p>
          <PinList {m} editing />
        {:else}
          <Empty title="No favorites yet" icon="star">
            In All tricks, choose Pin to favorites from a trick’s menu.
          </Empty>
        {/if}
      </section>
    {/if}
  </div>
</div>
