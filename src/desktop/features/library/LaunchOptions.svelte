<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Panel from '../../components/Panel.svelte'
  import type { Session } from '../../state/session.svelte'

  let { m, id }: { m: Session; id: string } = $props()
  const shared = $derived(m.sharedChannels(id))
  const app = $derived(shared ? { name: 'Channels' } : m.app(id))
</script>

{#if !app}
  <Panel {m} title="Trick unavailable">This trick is no longer listed.</Panel>
{:else}
  <Panel {m} title={'Open ' + app.name}>
    <p>
      {#if shared}
        Choose Channels in Pana’s app launcher or ask Pana for a card to open this shared trick.
      {:else}
        This version of Pana can’t open tricks directly from Desktop. Choose {app.name} in Pana’s app launcher
        or ask Pana for a card in chat.
      {/if}
    </p>
    <div class="actions wrap">
      <Button variant="primary" disabled={m.busy} onclick={() => m.ask({ id, origin: m.opener })}>
        Ask Pana in chat
      </Button>
      <Button variant="ghost" onclick={() => m.show(null)}>Cancel</Button>
    </div>
  </Panel>
{/if}
