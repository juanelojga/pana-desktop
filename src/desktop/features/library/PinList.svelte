<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Tool from '../../components/Tool.svelte'
  import Launch from './Launch.svelte'
  import { pins, save, move } from './library'
  import type { Session } from '../../state/session.svelte'

  let { m, editing }: { m: Session; editing: boolean } = $props()
  const ids = $derived(pins(m))
  let root: HTMLElement
  $effect(() => {
    if (!editing) return
    const el = root
    const drag = PanaDrag.attach({
      root: el,
      itemSelector: '[data-pin]',
      getId: (row) => row.dataset.pin,
      lists: () => [{ id: 'pins', el }],
      itemsIn: () => Array.from(el.querySelectorAll('[data-pin]')),
      ghostHost: () => el,
      onDrop: (id, target) => move(m, id, target.index),
    })
    return () => drag.destroy()
  })
</script>

{#if !ids.length}
  <div class="hint">
    <div class="pin-art" aria-hidden="true">
      <span>
        <Icon name="file-01" />
      </span>
      <span>
        <Icon name="mail-01" />
      </span>
      <span>
        <Icon name="star" />
      </span>
    </div>
    <strong>No favorites yet</strong>
    <p>Choose Pin to favorites from a trick’s menu.</p>
  </div>
{/if}
<div bind:this={root} class="pin-list">
  {#each ids as id, i (id)}
    {@const app = m.app(id)}
    {@const name = app?.name || 'Unavailable'}
    <div class="pin" data-pin={id}>
      <div class="bar">
        <Launch {m} {id} compact />
        {#if !app || editing}
          <Tool
            label={'Unpin ' + name}
            icon="cancel-01"
            onclick={() =>
              save(
                m,
                ids.filter((x) => x !== id),
                'Favorite removed',
              )}
          />
        {/if}
      </div>
      {#if editing}
        <div class="bar reorder" data-sheet-nodrag>
          <span class="grip" aria-hidden="true">
            <Icon name="drag-drop-vertical" />
          </span>
          <Tool
            label={'Move ' + name + ' up'}
            disabled={i === 0}
            icon="arrow-up-02"
            onclick={() => move(m, id, i - 1)}
          />
          <Tool
            label={'Move ' + name + ' down'}
            disabled={i === ids.length - 1}
            icon="arrow-down-02"
            onclick={() => move(m, id, i + 1)}
          />
        </div>
      {/if}
    </div>
  {/each}
</div>
