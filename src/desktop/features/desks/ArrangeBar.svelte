<script lang="ts">
  import Button from '../../components/Button.svelte'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'

  let { m, desk }: { m: Session; desk: Desk } = $props()
  const selected = $derived(m.selection)
</script>

<div class="arrange-bar">
  <div class="bar wrap">
    <span class="quiet" role="status">
      {selected.length} selected
    </span>
    <Button
      disabled={selected.length < 2}
      icon="grid-view"
      onclick={() => m.show({ type: 'name-stack', rev: desk.rev })}
    >
      Group
    </Button>
  </div>
  <p class="quiet">
    Drag or choose a position on this device. Select two or more items to create a shared stack.
  </p>
</div>
