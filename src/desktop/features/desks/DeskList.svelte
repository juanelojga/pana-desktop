<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Group from '../../components/Group.svelte'
  import Switch from '../../components/Switch.svelte'
  import Cover from './Cover.svelte'
  import FromChat from './FromChat.svelte'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const list = $derived(m.workspace.desks.filter((d) => !d.archived))
  const archived = $derived(m.workspace.desks.filter((d) => d.archived))
  const create = () => m.show({ type: 'name' })
</script>

<section class="desk-list">
  <div class="bar wrap">
    <h1 tabindex="-1">Desks</h1>
    <Button icon="add-01" variant="primary" onclick={create}>New desk</Button>
  </div>
  <FromChat {m} />
  {#if list.length}
    <div class="desk-cards">
      {#each list as d (d.id)}
        <button
          class="desk-card"
          aria-label={'Open ' + d.name}
          data-desk={d.id}
          onclick={() => m.visit({ view: 'desk', deskId: d.id })}
        >
          <Cover desk={d} small />
          <span class="bar">
            <span class="quiet">
              {d.items.length}
              {d.items.length === 1 ? 'item' : 'items'}
            </span>
            <Icon name="arrow-right-01" />
          </span>
        </button>
      {/each}
    </div>
  {:else}
    <div class="first-desk">
      <Cover small desk={{ cover: 'valley', name: '', subtitle: '' }} />
      <Empty title="Make room for a project">
        Keep the tricks you use together on one desk. Choose New desk to get started.
      </Empty>
    </div>
  {/if}
</section>
{#if archived.length > 0}
  <Group label="Finished desks" helper="Restoring checks which references are still available.">
    {#each archived as d (d.id)}
      <div class="pana-group__row">
        <span>{d.name}</span>
        <Button
          aria-label={'Restore ' + d.name}
          disabled={m.busy}
          onclick={() => m.edit({ kind: 'restore', desk: d.id, rev: d.rev })}
        >
          Restore
        </Button>
      </div>
    {/each}
  </Group>
{/if}
<div class="home-choice">
  <Group
    label="On this device"
    helper="Open your last desk when you visit Desktop. Switch this off to return to Home or All tricks."
  >
    <Switch
      label="Start with Desks"
      checked={m.device.home}
      onChange={(home) => {
        if (m.store({ home })) m.update({ error: null })
      }}
    />
  </Group>
</div>
