<script lang="ts">
  import { contextProps } from '../../components/ui'
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Menu from '../../components/Menu.svelte'
  import { describeReference } from './references'
  import { download } from '../../services/media'
  import type { Session } from '../../state/session.svelte'
  import type { MenuItem } from '../../types/workspace'
  import type { Desk, Shortcut } from '../../types/desk'

  let {
    m,
    desk,
    item,
    extra = [],
  }: { m: Session; desk: Desk; item: Shortcut; extra?: MenuItem[] } = $props()
  const src = $derived(m.reference(item.ref))
  const note = $derived(item.ref.startsWith('n:'))
  const name = $derived(src?.title || (note ? 'Note unavailable' : 'File unavailable'))
  const open = () => (note ? m.ask({ id: item.ref }) : download(m, desk, item))
  const relink = () => m.show({ type: 'relink', item: item.id })
  const approved = $derived(!!src?.excerpt && m.device.snapshots?.[item.ref] === src.revision)
  const actions = $derived.by(() => {
    const actions: MenuItem[] = []
    if (src) {
      actions.push({ label: note ? 'Ask Pana to open' : 'Download', run: open })
      if (src.excerpt)
        actions.push({
          label: approved ? 'Hide snapshot' : 'Show snapshot',
          run: () => {
            const snapshots = { ...m.device.snapshots }
            if (approved) delete snapshots[item.ref]
            else snapshots[item.ref] = src.revision
            if (m.store({ snapshots })) m.update({ error: null })
          },
        })
      actions.push({ label: 'Add to desk', run: () => m.show({ type: 'place', ref: item.ref }) })
    }
    actions.push({ label: 'Relink', run: relink }, ...extra, {
      label: 'Remove from desk',
      run: () => m.edit({ kind: 'remove', desk: desk.id, rev: desk.rev, item: item.id }),
    })
    return actions
  })
  const suffix = $derived(src?.title.split('.').pop())
</script>

<div class="tile reference">
  <button
    type="button"
    class="launch"
    disabled={!src}
    aria-disabled={!!m.busy}
    data-placement={item.id}
    aria-label={src ? (note ? 'Ask Pana to open ' : 'Download ') + name : name}
    {...contextProps(actions)}
    onclick={() => {
      if (!m.busy) open()
    }}
  >
    {#if !src}
      <span class="emblem">
        <Icon name="square-lock-02" size="lg" />
      </span>
    {:else if note}
      <span class="paper memo" aria-hidden="true">
        {#if approved}
          <span class="memo-lines">{src?.excerpt}</span>
        {:else}
          <Icon name="file-01" size="lg" />
        {/if}
      </span>
    {:else}
      <span class="paper document" aria-hidden="true">
        <Icon name="download-04" size="lg" />
        <b>{suffix && suffix.length <= 5 ? suffix.toUpperCase() : 'FILE'}</b>
      </span>
    {/if}
    <span class="ref-description">
      <span class="app-label">{name}</span>
      {#if src}
        <span class="quiet">{describeReference(src)}</span>
      {/if}
      {#if approved}
        <span class="quiet">
          Snapshot<span class="mobile-summary">{' · '}{src?.excerpt}</span>
        </span>
      {/if}
    </span>
  </button>
  {#if approved}
    <p class="snapshot-text">{src?.excerpt}</p>
  {/if}
  {#if !src}
    <Button small onclick={relink}>Relink</Button>
  {/if}
  <div class="tile-actions">
    <Menu label={'Manage ' + name} items={actions} />
  </div>
</div>
