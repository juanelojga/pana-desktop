<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Field from '../../components/Field.svelte'
  import Panel from '../../components/Panel.svelte'
  import { place } from './desks'
  import { describeReference } from './references'
  import { placement } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'
  import type { Desk, Shortcut } from '../../types/desk'

  let { m, desk, item }: { m: Session; desk: Desk; item?: Shortcut } = $props()
  let filter = $state('')
  const refs = $derived(
    m.workspace.refs.filter(
      (r) => m.reference(r.id) && (!item || (r.id[0] === item.ref[0] && r.id !== item.ref)),
    ),
  )
  const matches = $derived(
    refs.filter((r) =>
      (r.title + ' ' + describeReference(r))
        .toLocaleLowerCase()
        .includes(filter.trim().toLocaleLowerCase()),
    ),
  )
</script>

<Panel {m} title={item ? 'Relink' : 'Notes and files'}>
  <p class="quiet">
    Choose a reference Pana checked recently. Ask Pana again if an item is missing or its access
    check has expired.
  </p>
  {#if !!refs.length}
    <Field
      type="search"
      aria-label="Find a reference"
      icon="search-01"
      placeholder="Name, date or path"
      value={filter}
      oninput={(e) => (filter = e.currentTarget.value)}
    />
  {/if}
  {#if matches.length}
    <div class="picker">
      {#each matches as src (src.id)}
        {@const has = placement(desk, src.id)}
        <button
          type="button"
          class="launch compact"
          aria-label={(item ? 'Relink to ' : has ? 'Show ' : 'Add ') + src.title}
          disabled={m.busy || !!(item && has)}
          onclick={() =>
            item
              ? m.edit({
                  kind: 'relink',
                  desk: desk.id,
                  rev: desk.rev,
                  item: item.id,
                  ref: src.id,
                })
              : place(m, desk, src.id)}
        >
          <Icon name={src.kind === 'note' ? 'file-01' : 'archive-02'} size="lg" />
          <span class="ref-description">
            <strong>{src.title}</strong>
            <span class="quiet">{describeReference(src)}</span>
          </span>
          {#if has}
            <span class="quiet">{item ? 'On desk' : 'Show'}</span>
          {:else}
            <Icon name={item ? 'link-01' : 'add-01'} />
          {/if}
        </button>
      {/each}
    </div>
  {:else}
    <Empty title={refs.length ? 'No matches' : 'No references yet'} icon="file-01">
      {refs.length ? 'Try another search.' : 'Choose a note or an upload in chat to bring it here.'}
    </Empty>
  {/if}
  <Button onclick={() => m.ask({ references: true })}>Ask Pana for notes and files</Button>
  <Button variant="ghost" onclick={() => m.show(null)}>Cancel</Button>
</Panel>
