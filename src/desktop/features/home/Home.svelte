<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Tool from '../../components/Tool.svelte'
  import Empty from '../../components/Empty.svelte'
  import Launch from '../library/Launch.svelte'
  import Clock from './Clock.svelte'
  import { pins } from '../library/library'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const ids = $derived(pins(m))
  const choose = () => m.visit({ view: 'library', editing: true })
</script>

<section class="home-scene">
  <Clock />
  <div class="home-tray">
    <div class="bar">
      <h1 tabindex="-1">
        <Icon name="star" /> Favorites
      </h1>
      {#if ids.length > 0}
        <div class="actions">
          <Tool icon="add-01" label="Add favorites" onclick={choose} />
          <Tool
            icon="filter-horizontal"
            label="Manage favorites"
            onclick={() => m.show({ type: 'favorites' })}
          />
        </div>
      {/if}
    </div>
    {#if ids.length}
      <nav class="home-pins" aria-label="Favorites">
        {#each ids as id (id)}
          <Launch {m} {id} />
        {/each}
      </nav>
    {:else}
      <Empty title="Make this space yours" icon="pin">
        Pin your favorite tricks to open them here.
        {#snippet actions()}
          <Button onclick={choose}>Choose tricks</Button>
        {/snippet}
      </Empty>
    {/if}
  </div>
</section>
