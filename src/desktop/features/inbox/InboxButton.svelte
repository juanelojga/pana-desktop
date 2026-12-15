<script lang="ts">
  import Button from '../../components/Button.svelte'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const total = $derived(
    m.device.count !== false && m.workspace.inbox.filter((i) => !i.read).length,
  )
</script>

<Button
  icon={m.phone ? undefined : 'inbox'}
  small={m.phone}
  aria-label="Inbox"
  aria-expanded={!!m.side}
  variant="ghost"
  onclick={() => m.openSide(m.side ? null : 'inbox')}
>
  Inbox{' '}
  {#if !!total}
    <span class="pana-badge pana-badge--sm unread-count" title={total + ' unread'}>
      {total > 99 ? '99+' : total}
    </span>
  {/if}
</Button>
