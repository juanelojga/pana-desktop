<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Tool from '../../components/Tool.svelte'
  import Problem from '../../components/Problem.svelte'
  import Panel from '../../components/Panel.svelte'
  import Preferences from './Preferences.svelte'
  import Source from './Source.svelte'
  import Inbox from './Inbox.svelte'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const side = $derived(m.side)
</script>

{#snippet body()}
  {#if side !== 'inbox'}
    <div>
      <Button
        variant="ghost"
        small
        icon="arrow-left-01"
        onclick={() => m.openSide(side === 'source' ? 'prefs' : 'inbox')}
      >
        {side === 'source' ? 'Preferences' : 'Inbox'}
      </Button>
    </div>
  {/if}
  {#if side === 'inbox'}
    <Inbox {m} />
  {:else if side === 'source'}
    <Source {m} />
  {:else}
    <Preferences {m} />
  {/if}
{/snippet}
{#if side && (m.wide || !m.modal)}
  {@const title =
    side === 'inbox'
      ? 'Inbox'
      : side === 'source'
        ? m.app(m.sideSource)?.name || 'Trick settings'
        : 'Notification preferences'}
  {@const close = () => m.openSide(null)}
  {#if !m.wide}
    {#key String(m.phone)}
      <Panel {m} {title} onDismiss={close}>
        {@render body()}
      </Panel>
    {/key}
  {:else}
    <aside class="inbox-panel" tabindex="-1" aria-label={title}>
      <div class="bar">
        <h2>{title}</h2>
        <Tool label="Close" icon="cancel-01" onclick={close} />
      </div>
      {#if !m.modal}
        <Problem {m} />
      {/if}
      {@render body()}
    </aside>
  {/if}
{/if}
