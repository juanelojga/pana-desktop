<script lang="ts">
  import Button from './Button.svelte'
  import Banner from './Banner.svelte'
  import type { Session } from '../state/session.svelte'

  let { m }: { m: Session } = $props()
</script>

{#if m.busy && m.device.outbox && !m.error}
  <div class="saving quiet" role="status">Saving changes…</div>
{:else if m.error}
  <Banner title={m.error.message} error>
    {#if m.error.retry}
      <Button small onclick={m.error.retry}>Try again</Button>
    {/if}
  </Banner>
{/if}
