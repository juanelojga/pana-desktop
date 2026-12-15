<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Panel from '../../components/Panel.svelte'
  import { titleOf } from './references'
  import type { Session } from '../../state/session.svelte'
  import type { Modal } from '../../types/workspace'

  let { m, modal }: { m: Session; modal: Extract<Modal, { type: 'conflict' }> } = $props()
  const { change, intent } = $derived(modal)
  const desk = $derived('desk' in change && m.desk(change.desk))
  const destination = $derived('to' in change && m.desk(change.to))
  const retryable = $derived(
    !['undo', 'finish', 'restore', 'ungroup', 'group', 'put_in_stack', 'take_out'].includes(
      change.kind,
    ) &&
      (!('to' in change) || destination),
  )
</script>

{#if change.kind === 'undo'}
  <Panel {m} title="This desk changed">
    <p>Cannot undo this edit because an affected item changed. Your current desks are unchanged.</p>
    <Button onclick={() => m.visit({ view: 'list' })}>Review desks</Button>
  </Panel>
{:else}
  <Panel {m} title="This desk changed" form>
    {#if desk}
      <p>
        Check the latest version of <strong>{desk.name}</strong> before applying your change.
      </p>
      <ul class="review-items">
        {#each desk.items as i (i.id)}
          <li>{titleOf(m, i)}</li>
        {/each}
      </ul>
      {#if destination}
        <p>
          Destination <strong>{destination.name}</strong> now contains
          {destination.items.map((i) => titleOf(m, i)).join(', ') || 'no items'}.
        </p>
      {/if}
      {#if 'name' in change && change.name}
        <p>
          Rename to <strong>{change.name}</strong>
        </p>
      {/if}
    {:else}
      <p>This desk is no longer active.</p>
    {/if}
    <div class="buttons">
      <Button onclick={() => m.show(null)}>Cancel</Button>
      {#if !!desk && retryable}
        <Button
          variant="primary"
          disabled={m.busy}
          onclick={() =>
            'rev' in change &&
            m.edit(
              { ...change, rev: desk.rev, ...(destination ? { toRev: destination.rev } : {}) },
              intent,
            )}
        >
          Apply again
        </Button>
      {/if}
    </div>
  </Panel>
{/if}
