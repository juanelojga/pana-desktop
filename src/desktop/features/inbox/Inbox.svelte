<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Row from './Row.svelte'
  import { read } from './inbox'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const observed = $derived(m.workspace.inbox.filter((i) => !i.read).map((i) => i.id))
</script>

<div class="bar wrap">
  <Button
    variant="ghost"
    small
    icon="settings-01"
    aria-label="Notification preferences"
    onclick={() => m.openSide('prefs')}
  >
    Preferences
  </Button>
  {#if !!observed.length}
    <Button variant="ghost" small disabled={m.busy} onclick={() => read(m, observed)}>
      Mark all as read
    </Button>
  {/if}
</div>
{#if !m.workspace.inbox.length}
  <Empty title="Your inbox is empty" icon="inbox">
    Keep up with changes to your library and card requests.
    {#snippet actions()}
      <Button onclick={() => m.openSide('prefs')}>Choose updates</Button>
    {/snippet}
  </Empty>
{/if}
{#each [true, false] as priority (priority)}
  {@const rows = m.workspace.inbox.filter((i) => i.priority === priority)}
  {#if rows.length}
    <section>
      <h3>{priority ? 'Priority' : 'Earlier'}</h3>
      {#each rows as i (i.id)}
        <Row {m} item={i} />
      {/each}
    </section>
  {/if}
{/each}
