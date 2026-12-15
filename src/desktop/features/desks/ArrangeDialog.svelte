<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Button from '../../components/Button.svelte'
  import Panel from '../../components/Panel.svelte'
  import Group from '../../components/Group.svelte'
  import NameStack from './NameStack.svelte'
  import Finish from './Finish.svelte'
  import { member } from './arrange'
  import { titleOf } from './references'
  import { slots, stackLayout, reposition } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'
  import type { Arrange } from '../../types/workspace'
  import type { Desk } from '../../types/desk'

  let { m, desk, modal }: { m: Session; desk: Desk; modal: Arrange } = $props()

  const id = $derived('id' in modal ? modal.id : undefined)
  const item = $derived(member(desk, id))
  const order = $derived(slots(m.device.layouts?.[desk.id], desk))
  const current = $derived({ desk: desk.id, rev: desk.rev })
</script>

{#snippet cancel()}
  <Button variant="ghost" onclick={() => m.show(null)}>Cancel</Button>
{/snippet}
{#if modal.type === 'finish'}
  <Finish {m} {desk} rev={modal.rev} />
{:else if id && !item}
  <Panel {m} title="Item unavailable">
    This desk changed. Choose an item again.{@render cancel()}
  </Panel>
{:else if modal.type === 'name-stack'}
  <NameStack {m} {desk} {item} rev={modal.rev} />
{:else if modal.type === 'ungroup' && item?.children}
  {@const next = stackLayout(order, item)}
  <Panel {m} title="Ungroup stack?" form>
    <p>Remove the stack on every device. These are the free positions on this device.</p>
    {#if !!item.children.length}
      <Group label="Preview">
        {#each item.children as child (child.id)}
          <div class="pana-group__row">
            <span>{titleOf(m, child)}</span>
            <span class="pana-group__value">Slot {next.indexOf(child.id) + 1}</span>
          </div>
        {/each}
      </Group>
    {/if}
    <div class="buttons">
      {@render cancel()}
      <Button
        variant="primary"
        disabled={m.busy}
        onclick={() =>
          m.edit({ ...current, kind: 'ungroup', item: item.id }, { layouts: { [desk.id]: next } })}
      >
        Ungroup
      </Button>
    </div>
  </Panel>
{:else if modal.type === 'add-stack' && item?.children}
  {@const choices = desk.items.filter((i) => !i.children)}
  <Panel {m} title={'Add to ' + item.name}>
    {#if choices.length}
      <Group label="Move into this stack">
        {#each choices as c (c.id)}
          <button
            type="button"
            class="pana-group__row"
            disabled={m.busy}
            onclick={() => m.edit({ ...current, kind: 'put_in_stack', stack: item.id, item: c.id })}
          >
            {titleOf(m, c)}
            <Icon name="add-01" />
          </button>
        {/each}
      </Group>
    {:else}
      <p>Add an item to this desk first. Stacks cannot be nested.</p>
    {/if}
    {@render cancel()}
  </Panel>
{:else if modal.type === 'position' && item}
  <Panel {m} title="Choose a position">
    <p>Move {titleOf(m, item)} on this device. Choose an occupied slot to review a swap.</p>
    <Group label="Position">
      {#each [...order, null].slice(0, 1000) as key, i (i)}
        <button
          type="button"
          class="pana-group__row"
          aria-label={'Slot ' + (i + 1)}
          disabled={id === key}
          onclick={() => reposition(m, desk, item.id, i)}
        >
          Slot {i + 1}
          <span class="quiet">{key ? titleOf(m, member(desk, key)) : 'Free'}</span>
        </button>
      {/each}
    </Group>
    {@render cancel()}
  </Panel>
{:else if modal.type === 'swap' && item}
  {@const { index, displaced } = modal}
  {@const valid = order[index] === displaced}
  <Panel {m} title="Swap positions?" form>
    {#if valid}
      <p>
        Swap {titleOf(m, item)} and {titleOf(m, member(desk, displaced))} on this device?
      </p>
    {:else}
      <p>The layout changed. Choose a position again.</p>
    {/if}
    <div class="buttons">
      {@render cancel()}
      {#if valid}
        <Button variant="primary" onclick={() => reposition(m, desk, item.id, index, true)}>
          Swap
        </Button>
      {/if}
    </div>
  </Panel>
{:else if modal.type === 'transfer' && item}
  {@const { mode } = modal}
  {@const destinations = m.workspace.desks.filter((d) => !d.archived && d.id !== desk.id)}
  {@const verb = mode === 'move' ? 'Move' : 'Add'}
  <Panel {m} title={verb + ' to desk'}>
    <p>{titleOf(m, item)}</p>
    {#if destinations.length}
      <Group label="Choose a desk">
        {#each destinations as d (d.id)}
          <button
            type="button"
            class="pana-group__row"
            disabled={m.busy}
            aria-label={verb + ' to ' + d.name}
            onclick={() =>
              m.edit({ ...current, kind: mode, item: item.id, to: d.id, toRev: d.rev })}
          >
            {d.name}
            <Icon name="arrow-right-01" />
          </button>
        {/each}
      </Group>
    {:else}
      <p>Create another desk before transferring items.</p>
    {/if}
    {@render cancel()}
  </Panel>
{/if}
