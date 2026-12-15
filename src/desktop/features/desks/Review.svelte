<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Banner from '../../components/Banner.svelte'
  import Field from '../../components/Field.svelte'
  import Group from '../../components/Group.svelte'
  import { showChat, discard, candidate, matching, revision } from './rewind'
  import { placement } from '../../services/workspace'
  import { untrack } from 'svelte'
  import type { Session } from '../../state/session.svelte'
  import type { Proposal } from '../../types/desk'

  let { m, draft }: { m: Session; draft: Proposal } = $props()
  let name = $state(untrack(() => draft.name))
  const desk = $derived(matching(m, name))
  const items = $derived(draft.choices.map((c) => candidate(m, c)))
  const available = $derived(items.filter((i) => i.app).map((i) => i.id))
  let checked = $state(untrack(() => available))
  let observed = $state(untrack(() => revision(draft, desk)))
  const selected = $derived(available.filter((id) => checked.includes(id)))
  const changed = $derived(!!m.comparison || observed !== revision(draft, desk))
  const duplicate = (i: ReturnType<typeof candidate>) =>
    desk && i.app && i.ref && placement(desk, i.ref)
  const duplicates = $derived(items.filter((i) => selected.includes(i.id) && duplicate(i)).length)
  const retrying = $derived(m.error && m.device.outbox?.draft === draft.id)
  const valid = $derived(name.trim() && selected.length > 0 && !desk?.archived && !retrying)
  const saveLabel = $derived(changed ? 'Confirm changes' : desk ? 'Save changes' : 'Save desk')
  $effect(() => {
    if (selected.length !== checked.length && !document.hidden) checked = selected
  })
  function rename(e: Event & { currentTarget: HTMLInputElement }) {
    const value = e.currentTarget.value
    if (!changed) observed = revision(draft, matching(m, value))
    name = value
    if (m.comparison) m.comparison = null
    if (m.error) m.update({ error: null })
  }
  function save(e: SubmitEvent) {
    e.preventDefault()
    if (!valid || m.busy) return
    m.edit({
      kind: 'rewind',
      draft: draft.id,
      version: draft.version,
      name: name.trim(),
      desk: desk?.id,
      rev: desk?.rev,
      selected,
    })
  }
</script>

<section class="rewind">
  <div class="bar">
    <Button variant="ghost" icon="arrow-left-01" onclick={() => m.visit({ view: 'list' })}>
      All desks
    </Button>
    {#if m.phone && parent !== window}
      <Button variant="ghost" icon="message-01" onclick={showChat}>Back to chat</Button>
    {/if}
  </div>
  <h1 tabindex="-1">Save as a desk</h1>
  <form class="editor" onsubmit={save}>
    <Field
      label="Desk name"
      required
      id="review-name"
      maxlength={64}
      value={name}
      oninput={rename}
      disabled={m.busy}
    />
    {#if changed}
      <Banner title="Review the changes">
        The desk or access changed. Check the updated list before confirming.
      </Banner>
    {/if}
    {#if desk?.archived}
      <Banner title="That desk is finished">Choose a new name or restore the desk first.</Banner>
    {:else if desk}
      <div class="comparison" role="status">
        <strong>Update {desk.name}</strong>
        <span>
          {selected.length - duplicates} to add · {duplicates} already here
        </span>
        <p class="quiet">Existing items and positions will stay in place.</p>
      </div>
    {/if}
    {#if items.length}
      <Group>
        {#each items as item (item.id)}
          {@const { app, id } = item}
          {@const has = !!duplicate(item)}
          <label class="pana-group__row candidate">
            <input
              class="pana-checkbox"
              type="checkbox"
              disabled={!app || m.busy}
              aria-label={app?.name || 'Unavailable'}
              checked={selected.includes(id)}
              onchange={(e) => {
                checked = e.currentTarget.checked
                  ? [...selected, id]
                  : selected.filter((i) => i !== id)
                if (m.error) m.update({ error: null })
              }}
            />
            <Icon name={app?.icon || 'information-circle'} size="lg" />
            <span class="candidate-copy">
              <span>{app?.name || 'Unavailable'}</span>
              <span class="quiet">{item.detail}</span>
            </span>
            {#if has}
              <span class="quiet duplicate">Already here</span>
            {/if}
          </label>
        {/each}
        {#snippet label()}
          <span class="bar wrap">
            <span>From this chat</span>
            <span aria-live="polite">{selected.length} selected</span>
          </span>
        {/snippet}
      </Group>
    {:else}
      <Empty icon="message-01" title="No suggestions">
        Ask Pana for a desk with an installed trick, note or upload.
      </Empty>
    {/if}
    <p class="quiet review-note">
      <Icon name="information-circle" />
      Notes and tricks open by card. Files stay linked to the original upload. Your chat stays in Pana.
    </p>
    <div class="bar review-actions">
      <Button variant="ghost" disabled={m.busy} onclick={() => discard(m, draft.id)}>Cancel</Button>
      <Button type="submit" disabled={!valid || m.busy} variant="primary">
        {m.busy && m.device.outbox ? 'Saving…' : saveLabel}
      </Button>
    </div>
  </form>
</section>
