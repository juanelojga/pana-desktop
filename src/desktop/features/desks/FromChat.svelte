<script lang="ts">
  import { flushSync } from 'svelte'
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Group from '../../components/Group.svelte'
  import { suggest, discard } from './rewind'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const drafts = $derived(m.workspace.drafts)

  // Navigation must expose the review field to keyboard input immediately.
  function review(draftId: string) {
    flushSync(() => m.visit({ view: 'review', draftId }))
  }
</script>

{#if drafts.length > 0}
  <Group label="From chat">
    {#each drafts as d (d.id)}
      {#if d.status === 'ready'}
        <button
          type="button"
          class="pana-group__row"
          aria-label={'Review ' + d.name}
          onclick={() => review(d.id)}
        >
          <span>
            Review <strong>{d.name}</strong>
          </span>
          <Icon name="arrow-right-01" />
        </button>
      {:else}
        {@const waiting = d.status === 'waiting'}
        <div class="pana-group__row wrap">
          <span role="status">
            {waiting ? 'Waiting for suggestions' : 'Could not get suggestions'}
          </span>
          <div class="actions">
            {#if !waiting}
              <Button small disabled={m.busy} onclick={() => suggest(m, d.id)}>Try again</Button>
            {/if}
            <Button small disabled={m.busy} variant="ghost" onclick={() => discard(m, d.id)}>
              {waiting ? 'Cancel' : 'Dismiss'}
            </Button>
          </div>
        </div>
      {/if}
    {/each}
  </Group>
{/if}
<div class="from-chat">
  <Button
    icon="message-01"
    variant="ghost"
    disabled={m.busy || drafts.some((d) => d.status === 'waiting')}
    onclick={() => suggest(m)}
  >
    Save from chat
  </Button>
</div>
