<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Banner from '../../components/Banner.svelte'
  import Menu from '../../components/Menu.svelte'
  import Grid from './Grid.svelte'
  import Cover from './Cover.svelte'
  import { undo } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'

  let { m, desk }: { m: Session; desk: Desk } = $props()
  const list = $derived(m.workspace.desks.filter((d) => !d.archived))
  const choices = $derived(
    list.map((d) => ({
      value: d.id,
      label: d.name,
      run: () => m.visit({ view: 'desk', deskId: d.id }),
    })),
  )
  const options = $derived([
    { label: 'Get desk card', run: () => m.ask({ id: 'd:' + desk.id }) },
    { label: 'Rename desk', run: () => m.show({ type: 'name', desk: desk.id, rev: desk.rev }) },
    { label: 'New desk', run: () => m.show({ type: 'name' }) },
    ...(m.device.undo && (m.device.undo.original || m.device.undo.desk === desk.id)
      ? [{ label: 'Undo last change', run: () => undo(m) }]
      : []),
    { label: 'Finish desk', run: () => m.show({ type: 'finish', rev: desk.rev }) },
  ])
  const add = () => m.show({ type: 'picker' })
</script>

<section class="desk-board">
  <div class="bar wrap">
    <Menu label="Switch desk" icon="arrow-down-01" items={choices}>Switch desk</Menu>
    <div class="actions">
      <Button icon="add-01" variant="primary" onclick={add}>Add</Button>
      <Menu label="Desk options" items={options} />
    </div>
  </div>
  {#if m.reviewed === desk.id}
    <Banner title="Saved to Desks">
      <Button small disabled={m.busy} onclick={() => m.ask({ id: 'd:' + desk.id })}>
        Get desk card
      </Button>
    </Banner>
  {/if}
  <Cover {desk} />
  <div class="bar">
    <h2 class="major">
      {desk.items.some((i) => !i.ref?.startsWith('t:')) ? 'On this desk' : 'Shortcuts'}
    </h2>
    {#if !!desk.items.length}
      <Button
        variant="ghost"
        aria-pressed={m.arranging}
        onclick={() => m.update({ arranging: !m.arranging, selection: [], expanded: null })}
      >
        {m.arranging ? 'Done' : 'Arrange'}
      </Button>
    {/if}
  </div>
  {#if !desk.items.length}
    <Empty title="Your desk is empty">
      Put an installed trick here to keep it close.
      {#snippet actions()}
        <Button onclick={add}>Add a shortcut</Button>
      {/snippet}
    </Empty>
  {:else}
    <Grid {m} {desk} />
  {/if}
</section>
