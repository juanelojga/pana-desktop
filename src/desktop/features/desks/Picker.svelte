<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Field from '../../components/Field.svelte'
  import Panel from '../../components/Panel.svelte'
  import Emblem from '../library/Emblem.svelte'
  import { place } from './desks'
  import { placement } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'

  let { m, desk }: { m: Session; desk: Desk } = $props()
  let filter = $state('')
  const matches = $derived(
    m.workspace.library.filter((a) =>
      a.name.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()),
    ),
  )
</script>

<Panel {m} title={'Add to ' + desk.name}>
  <Button icon="file-01" onclick={() => m.show({ type: 'references' })}>Notes and files</Button>
  <Field
    type="search"
    placeholder="Find a trick"
    aria-label="Find a trick"
    icon="search-01"
    value={filter}
    oninput={(e) => (filter = e.currentTarget.value)}
  />
  {#if matches.length}
    <div class="picker">
      {#each matches as app (app.id)}
        {@const ref = 't:' + app.id}
        {@const has = placement(desk, ref)}
        <button
          type="button"
          class="launch compact"
          disabled={m.busy}
          aria-label={(has ? 'Show ' : 'Add ') + app.name}
          onclick={() => place(m, desk, ref)}
        >
          <Emblem {app} />
          <span class="app-label">{app.name}</span>
          {#if has}
            <span class="quiet">Show</span>
          {:else}
            <Icon name="add-01" />
          {/if}
        </button>
      {/each}
    </div>
  {:else if m.workspace.library.length}
    <Empty title="No matches">Try a different name.</Empty>
  {:else}
    <Empty title="No tricks yet">
      Ask Pana for your installed tricks.
      {#snippet actions()}
        <Button onclick={() => m.ask({ sync: true })}>Get my tricks</Button>
      {/snippet}
    </Empty>
  {/if}
</Panel>
