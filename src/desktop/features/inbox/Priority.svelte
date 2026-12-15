<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Banner from '../../components/Banner.svelte'
  import { describe, openAlert } from './inbox'
  import { dismiss } from '../../services/delivery'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const item = $derived(m.workspace.inbox.find((i) => i.id === m.banner))
</script>

{#if item?.source && !item.read && !m.notificationsBlocked && m.device.banners && !m.modal && !m.side}
  {@const info = describe(m, item)}
  {#if info.action}
    <section class="priority" aria-label="Priority update">
      <Banner title={m.device.details ? info.title : 'New priority update'}>
        {#if m.device.details}
          <p>{info.body}</p>
        {/if}
        <div class="actions wrap">
          <Button small variant="primary" disabled={m.busy} onclick={() => openAlert(m, item)}>
            Open
          </Button>
          <Button small onclick={() => dismiss(m, true)}>Snooze 10 min</Button>
          <Button small variant="ghost" onclick={() => dismiss(m)}>Dismiss</Button>
        </div>
      </Banner>
    </section>
  {/if}
{/if}
