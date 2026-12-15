<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Field from '../../components/Field.svelte'
  import Panel from '../../components/Panel.svelte'
  import Group from '../../components/Group.svelte'
  import Selector from '../../components/Selector.svelte'
  import Cover from './Cover.svelte'
  import { choices } from './desks'
  import { untrack } from 'svelte'
  import type { Session } from '../../state/session.svelte'
  import type { Modal } from '../../types/workspace'

  let { m, modal }: { m: Session; modal: Extract<Modal, { type: 'name' }> } = $props()
  const desk = $derived(modal.desk ? m.desk(modal.desk) : null)
  let name = $state(untrack(() => desk?.name || ''))
  let subtitle = $state(untrack(() => desk?.subtitle || ''))
  let cover = $state(untrack(() => desk?.cover || 'valley'))
  const setCover = (value: string) => {
    cover = value
  }
  const valid = $derived(name.trim().length > 0)
  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    if (!valid || m.busy) return
    const edit =
      modal.desk !== undefined
        ? { kind: 'rename' as const, desk: modal.desk, rev: modal.rev }
        : { kind: 'create' as const, include: modal.include }
    m.edit({ ...edit, name: name.trim(), subtitle: subtitle.trim(), cover })
  }
</script>

<Panel {m} title={desk ? 'Rename desk' : 'New desk'} form>
  <form class="editor" onsubmit={submit}>
    <Cover small desk={{ cover, name: name || 'Your desk', subtitle }} />
    <Field
      id="desk-name"
      autofocus
      required
      maxlength={64}
      label="Desk name"
      value={name}
      oninput={(e) => (name = e.currentTarget.value)}
    />
    <Field
      id="subtitle"
      label="Subtitle (optional)"
      maxlength={90}
      value={subtitle}
      oninput={(e) => (subtitle = e.currentTarget.value)}
    />
    <Group label="Appearance">
      <Selector label="Cover" value={cover} options={choices} onChange={setCover} />
    </Group>
    <div class="buttons">
      <Button variant="ghost" disabled={m.busy} onclick={() => m.show(null)}>Cancel</Button>
      <Button type="submit" variant="primary" disabled={!valid || m.busy}>
        {m.busy ? 'Saving…' : desk ? 'Save changes' : 'Create desk'}
      </Button>
    </div>
  </form>
</Panel>
