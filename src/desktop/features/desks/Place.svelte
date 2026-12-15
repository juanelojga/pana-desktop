<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Panel from '../../components/Panel.svelte'
  import Group from '../../components/Group.svelte'
  import Emblem from '../library/Emblem.svelte'
  import { place } from './desks'
  import { referenceApp } from './references'
  import { placement } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'

  let { m, refKey }: { m: Session; refKey: string } = $props()
  const app = $derived(referenceApp(m, refKey))
</script>

{#if !app}
  <Panel {m} title="Unavailable">
    <p>This shortcut is no longer available.</p>
  </Panel>
{:else}
  {@const list = m.workspace.desks.filter((d) => !d.archived)}
  <Panel {m} title="Add to desk">
    <div class="actions">
      <Emblem {app} />
      <strong>{app.name}</strong>
    </div>
    {#if list.length}
      <Group label="Choose a desk">
        {#each list as d (d.id)}
          {@const has = placement(d, refKey)}
          <button
            class="pana-group__row"
            type="button"
            disabled={m.busy}
            aria-label={(has ? 'Show in ' : 'Add to ') + d.name}
            onclick={() => place(m, d, refKey)}
          >
            <span>{d.name}</span>
            {#if has}
              <span class="pana-group__value">Show</span>
            {/if}
            <Icon name={has ? 'arrow-right-01' : 'add-01'} />
          </button>
        {/each}
      </Group>
    {:else}
      <p>Create a desk to keep this shortcut.</p>
    {/if}
    <Button icon="add-01" onclick={() => m.show({ type: 'name', include: refKey })}>
      New desk
    </Button>
  </Panel>
{/if}
