<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Emblem from '../library/Emblem.svelte'
  import { read, describe, openAlert } from './inbox'
  import type { Session } from '../../state/session.svelte'
  import type { Alert } from '../../types/workspace'

  let { m, item }: { m: Session; item: Alert } = $props()
  const { title, body, app, action } = $derived(describe(m, item))
  const stamp = $derived(new Date(item.created * 1000))
</script>

<article class={'update' + (item.read ? '' : ' unread')} aria-label={title}>
  <div class="actions">
    {#if app}
      <Emblem {app} />
    {:else}
      <Icon name={action ? 'grid-view' : 'square-lock-02'} />
    {/if}
    <strong>{title}</strong>
  </div>
  {#if body}
    <p>{body}</p>
  {/if}
  <div class="quiet">
    {item.read ? 'Read' : 'Unread'} ·{' '}
    <time datetime={stamp.toISOString()}>
      {stamp.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })}
    </time>
  </div>
  <div class="actions wrap">
    {#if action}
      <Button variant="secondary" small disabled={m.busy} onclick={() => openAlert(m, item)}>
        {action}
      </Button>
    {/if}
    {#if !item.read}
      <Button small variant="ghost" disabled={m.busy} onclick={() => read(m, [item.id])}>
        Mark as read
      </Button>
    {/if}
  </div>
</article>
