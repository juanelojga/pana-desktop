<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Tool from '../../components/Tool.svelte'
  import Panel from '../../components/Panel.svelte'
  import Dock from './Dock.svelte'
  import PinList from './PinList.svelte'
  import { pins } from './library'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const ids = $derived(pins(m))
</script>

{#if m.view !== 'home' && !m.configuring}
  {#if m.compact}
    {#key ids.join('/')}
      <Dock {m} {ids} />
    {/key}
  {:else}
    <nav class="favorites" aria-label="Favorites">
      <div class="bar">
        <h2>Favorites</h2>
        <Tool
          label="Manage favorites"
          icon="settings-01"
          onclick={() => m.show({ type: 'favorites' })}
        />
      </div>
      <PinList {m} editing={m.editing} />
    </nav>
  {/if}
{/if}
{#if m.modal?.type === 'favorites'}
  <Panel {m} title="Favorites">
    <PinList {m} editing />
    <Button
      icon="grid-view"
      onclick={() => {
        m.visit({ view: 'library', editing: true })
        requestAnimationFrame(() => document.getElementById('all-tricks')?.focus())
      }}
    >
      Edit in All tricks
    </Button>
  </Panel>
{/if}
