<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Icon from '../../components/Icon.svelte'
  import Tool from '../../components/Tool.svelte'
  import Widget from './Widget.svelte'
  import { context, requestChannels, timestamp } from './channels'
  import type { Session } from '../../state/session.svelte'

  let { m, remove }: { m: Session; remove: () => void } = $props()
  let unread = $state(false)
  const preview = $derived(m.workspace.channels)
  const target = $derived(preview?.target)
  const ready = $derived(preview?.status === 'ready')
  const waiting = $derived(preview?.status === 'pending')
  const items = $derived(preview?.items ?? [])
  const confirmed = $derived(items.filter((item) => item.unread))
  const unknown = $derived(items.some((item) => item.unread === null))
  const rows = $derived((unread ? confirmed : items).slice(0, 3))

  function filters(group: HTMLElement) {
    PanaSegmented.bind(group)
    function change(event: Event) {
      if (event instanceof CustomEvent) unread = event.detail.value === 'unread'
    }
    group.addEventListener('change', change)
    return { destroy: () => group.removeEventListener('change', change) }
  }
</script>

<Widget title="Channels" icon="message-01">
  {#snippet controls()}
    <div class="actions">
      {#if ready}
        <div
          class="pana-segmented"
          class:pana-segmented--sm={m.phone}
          role="radiogroup"
          aria-label="Filter messages"
          use:filters
        >
          <button
            type="button"
            class="pana-segmented__item"
            role="radio"
            data-value="all"
            aria-checked={!unread}
            tabindex={unread ? -1 : 0}
          >
            All
          </button>
          <button
            type="button"
            class="pana-segmented__item"
            role="radio"
            data-value="unread"
            aria-checked={unread}
            tabindex={unread ? 0 : -1}
          >
            Unread{confirmed.length && m.device.count !== false ? ' · ' + confirmed.length : ''}
          </button>
        </div>
      {/if}
      <Tool icon="cancel-01" label="Remove Channels widget" onclick={remove} />
    </div>
  {/snippet}

  {#if rows.length}
    <ul
      class="pana-list pana-list--divided"
      class:pana-list--comfortable={!m.phone}
      aria-label={unread ? 'Unread messages' : 'Messages sent to me'}
    >
      {#each rows as item (item.id)}
        {@const when = new Date(item.sent * 1000)}
        <li
          class="pana-list__item"
          class:pana-list__item--unread={item.unread}
          class:pana-list__item--emphasized={!item.unread}
        >
          <span class="pana-list__start">
            <span class="pana-avatar" aria-hidden="true">
              <span class="pana-avatar__initials">
                {item.sender
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => Array.from(word)[0])
                  .join('')}
              </span>
            </span>
          </span>
          <span class="pana-list__content">
            <span class="actions">
              <span class="pana-list__title">{item.sender}</span>
              <span class="quiet channel-context">· {context(item, m.phone)}</span>
              <time
                class="quiet actions"
                datetime={when.toISOString()}
                title={when.toLocaleString()}
              >
                {#if item.unread}
                  <span
                    class="pana-status-dot pana-status-dot--accent"
                    role="img"
                    aria-label="Unread"
                  ></span>
                {/if}
                {timestamp(item.sent)}
              </time>
            </span>
            <span class="pana-list__description">{item.text}</span>
          </span>
        </li>
      {/each}
    </ul>
  {:else if ready}
    <div role="status">
      <Empty
        icon="message-01"
        title={unread && unknown
          ? 'Unread status unavailable'
          : unread
            ? 'No unread messages'
            : 'No messages yet'}
      >
        {unread
          ? 'Select All to see recent messages.'
          : 'Direct messages, mentions and replies will appear here.'}
      </Empty>
    </div>
  {:else if waiting && !m.error}
    <p class="hint" role="status">Waiting for Pana to check your messages…</p>
  {:else}
    <p class="hint" role="status">
      {#if preview?.status === 'unavailable'}
        Pana couldn’t verify your access to Channels.
      {:else if preview?.status === 'failed'}
        Pana couldn’t load your messages. Try again.
      {:else}
        Ask Pana to show recent direct messages, mentions and replies here for 10 minutes.
      {/if}
    </p>
  {/if}

  {#snippet footer()}
    {#if target}
      <Button
        small
        variant="ghost"
        data-launch-channels={m.sharedChannels(target) ? 'shared' : 'installed'}
        aria-disabled={m.busy}
        onclick={() => m.launch(target)}
      >
        View all messages <Icon name="arrow-right-01" />
      </Button>
    {/if}
    {#if ready}
      <Button
        small
        variant="ghost"
        icon="refresh-01"
        aria-label="Ask Pana to refresh"
        disabled={m.busy}
        onclick={() => requestChannels(m)}
      >
        Ask Pana
      </Button>
    {:else}
      <Button
        small
        variant={target ? 'ghost' : 'secondary'}
        disabled={m.busy}
        onclick={() => requestChannels(m)}
      >
        {waiting && !m.error ? 'Ask Pana again' : 'Ask Pana to refresh'}
      </Button>
    {/if}
  {/snippet}
</Widget>

<style>
  .channel-context {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  time {
    margin-inline-start: auto;
    flex: none;
    font-variant-numeric: tabular-nums;
  }
  li:nth-child(3n + 1) {
    --pana-color-neutral: var(--pana-tint-purple);
  }
  li:nth-child(3n + 2) {
    --pana-color-neutral: var(--pana-tint-teal);
  }
  li:nth-child(3n) {
    --pana-color-neutral: var(--pana-tint-orange);
  }
</style>
