<script lang="ts">
  import Tool from '../../components/Tool.svelte'
  import Empty from '../../components/Empty.svelte'
  import Tile from './Tile.svelte'
  import { expand } from './arrange'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'
  import type { Stack as StackItem } from '../../types/desk'

  let { m, desk, item }: { m: Session; desk: Desk; item: StackItem } = $props()
  const add = () => m.show({ type: 'add-stack', id: item.id })
</script>

<section id="expanded-stack" class="stack-content" tabindex="-1" aria-label={item.name + ' stack'}>
  <div class="bar wrap">
    <h3 class="major">{item.name}</h3>
    <div class="actions">
      <Tool label="Add to stack" icon="add-01" onclick={add} />
      <Tool label="Close stack" icon="cancel-01" onclick={() => expand(m, item.id)} />
    </div>
  </div>
  {#if !item.children.length}
    <Empty title="This stack is empty">Add an item from this desk.</Empty>
  {:else}
    <div class="stack-list">
      {#each item.children as child (child.id)}
        <Tile {m} {desk} item={child} stack={item} />
      {/each}
    </div>
  {/if}
</section>
