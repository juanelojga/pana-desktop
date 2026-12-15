<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import { titleOf } from './references'
  import type { Session } from '../../state/session.svelte'
  import type { Item } from '../../types/desk'

  let { m, item }: { m: Session; item: Item } = $props()
  const name = $derived(titleOf(m, item))
  const selected = $derived(m.selection.includes(item.id))
</script>

<div class="bar grab-bar">
  <span class="grip" aria-hidden="true">
    <Icon name="drag-drop-vertical" />
  </span>
  {#if !item.children}
    <input
      type="checkbox"
      class="pana-checkbox"
      aria-label={'Select ' + name}
      checked={selected}
      onchange={() =>
        m.update({
          selection: selected
            ? m.selection.filter((id) => id !== item.id)
            : [...m.selection, item.id],
        })}
    />
  {/if}
  <Button
    small
    variant="ghost"
    aria-label={'Position ' + name}
    onclick={() => m.show({ type: 'position', id: item.id })}
  >
    Position
  </Button>
</div>
