<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Field from '../../components/Field.svelte'
  import Panel from '../../components/Panel.svelte'
  import { untrack } from 'svelte'
  import type { Session } from '../../state/session.svelte'
  import type { Desk, Item } from '../../types/desk'

  let { rev, m, desk, item }: { rev: number; m: Session; desk: Desk; item?: Item } = $props()
  let name = $state(untrack(() => (item?.children && item.name) || ''))
  const create = (e: SubmitEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const data = { desk: desk.id, rev, name: name.trim() }
    if (item) m.edit({ ...data, kind: 'rename_stack', stack: item.id })
    else m.edit({ ...data, kind: 'group', items: m.selection }, { first: m.selection[0] })
  }
</script>

<Panel {m} title={item ? 'Rename stack' : 'New stack'} form>
  <form class="editor" onsubmit={create}>
    <Field
      label="Stack name"
      id="stack-name"
      value={name}
      autofocus
      required
      maxlength={64}
      oninput={(e) => (name = e.currentTarget.value)}
    />
    {#if !item}
      <p class="quiet">
        Group {m.selection.length} items at the first selected position. This changes membership on all
        devices.
      </p>
    {/if}
    <div class="buttons">
      <Button onclick={() => m.show(null)}>Cancel</Button>
      <Button type="submit" variant="primary" disabled={!name.trim() || m.busy}>
        {item ? 'Save changes' : 'Create stack'}
      </Button>
    </div>
  </form>
</Panel>
