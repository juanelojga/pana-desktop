<script lang="ts">
  import Stack from './Stack.svelte'
  import Expanded from './Expanded.svelte'
  import ArrangeBar from './ArrangeBar.svelte'
  import Controls from './Controls.svelte'
  import Tile from './Tile.svelte'
  import { slots, reposition } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'

  let { m, desk }: { m: Session; desk: Desk } = $props()
  let ref: HTMLElement
  const order = $derived.by(() => {
    const order = slots(m.device.layouts?.[desk.id], desk)
    if (m.arranging && order.length < 1000) order.push(null)
    return order
  })
  const items = $derived(new Map(desk.items.map((i) => [i.id, i])))
  const expanded = $derived(m.expanded ? items.get(m.expanded) : undefined)
  const revision = $derived(desk.rev)
  const deskId = $derived(desk.id)

  $effect(() => {
    if (!m.arranging) return
    // A changed board invalidates a drag, even if the pointer is still down.
    const startedOn = deskId
    const startedAt = revision
    const root = ref
    const targets = () => Array.from(root.querySelectorAll<HTMLElement>('[data-slot]'))
    const drag = PanaDrag.attach({
      root,
      itemSelector: '[data-movable]',
      getId: (el) => el.dataset.movable,
      lists: () => targets().map((el, index) => ({ id: index, el })),
      itemsIn: () => [],
      ghostHost: (index) => targets()[index],
      onDrop: (id, target) => {
        const current = m.desk()
        if (target && current?.id === startedOn && current.rev === startedAt)
          reposition(m, current, id, target.list)
      },
    })
    return () => drag.destroy()
  })
</script>

{#if m.arranging}
  <ArrangeBar {m} {desk} />
{/if}
<div bind:this={ref} class={'tiles board-slots' + (m.arranging ? ' arranging' : '')}>
  {#each order as id, index (id || 'gap-' + index)}
    {@const item = id ? items.get(id) : undefined}
    <div class="slot" data-slot={index}>
      {#if item}
        <div
          data-movable={item.id}
          class={'movable' + (m.selection.includes(item.id) ? ' selected' : '')}
        >
          {#if m.arranging}
            <Controls {m} {item} />
          {/if}
          {#if item.children}
            <Stack {m} {desk} {item} />
          {:else}
            <Tile {m} {desk} {item} />
          {/if}
        </div>
      {:else if m.arranging}
        <span class="quiet empty-slot">Slot {index + 1}</span>
      {/if}
    </div>
  {/each}
</div>
{#if expanded?.children}
  <Expanded {m} {desk} item={expanded} />
{/if}
