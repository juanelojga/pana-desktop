<script lang="ts">
  import Button from './components/Button.svelte'
  import Banner from './components/Banner.svelte'
  import type { Session } from './state/session.svelte'

  let { m }: { m: Session } = $props()
  const p = $derived(m.pending)
  let stale = $state(false)
  $effect(() => {
    stale = false
    if (p?.status !== 'pending') return
    const timer = setTimeout(
      () => {
        stale = true
      },
      Math.max(0, p.since + 60000 - Date.now()),
    )
    return () => clearTimeout(timer)
  })
</script>

{#if p}
  {@const waiting = p.status === 'pending'}
  <Banner
    title={stale
      ? 'Still waiting for Pana'
      : waiting
        ? 'Waiting for Pana'
        : p.status === 'ready'
          ? 'Your card is in chat'
          : p.status === 'unavailable'
            ? 'Item unavailable'
            : 'Could not get a card'}
  >
    <div class="bar wrap">
      {waiting
        ? 'Check the conversation for a reply.'
        : p.status === 'ready'
          ? 'Tap the card to open it.'
          : 'Check access with Pana.'}
      <div class="actions">
        {#if stale || p.status === 'failed'}
          <Button small onclick={() => m.ask(p)}>Try again</Button>
        {/if}
        <Button
          small
          variant="ghost"
          onclick={() => {
            const origin = p.origin
            m.update({ pending: null })
            ;(origin?.isConnected
              ? origin
              : document.querySelector<HTMLElement>('main h1')
            )?.focus()
          }}
        >
          Dismiss
        </Button>
      </div>
    </div>
  </Banner>
{/if}
