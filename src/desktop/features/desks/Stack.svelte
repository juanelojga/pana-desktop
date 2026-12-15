<script lang="ts">
  import { contextProps } from '../../components/ui'
  import Icon from '../../components/Icon.svelte'
  import Menu from '../../components/Menu.svelte'
  import { expand, extraActions } from './arrange'
  import { referenceApp } from './references'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'
  import type { Stack as StackItem } from '../../types/desk'

  let { m, desk, item }: { m: Session; desk: Desk; item: StackItem } = $props()
  const expanded = $derived(m.expanded === item.id)
  const actions = $derived([
    {
      label: 'Rename stack',
      run: () => m.show({ type: 'name-stack', id: item.id, rev: desk.rev }),
    },
    { label: 'Add to stack', run: () => m.show({ type: 'add-stack', id: item.id }) },
    ...extraActions(m, desk, item),
    { label: 'Ungroup', run: () => m.show({ type: 'ungroup', id: item.id }) },
  ])
</script>

<div class="tile stack">
  <button
    class="launch"
    type="button"
    data-placement={item.id}
    onclick={() => expand(m, item.id)}
    aria-label={(expanded ? 'Close' : 'Open') + ' stack ' + item.name}
    aria-expanded={expanded}
    aria-controls={expanded ? 'expanded-stack' : undefined}
    {...contextProps(actions)}
  >
    <span class="stack-art" aria-hidden="true">
      {#each item.children.slice(0, 4) as child (child.id)}
        <span>
          <Icon name={referenceApp(m, child.ref)?.icon || 'square-lock-02'} />
        </span>
      {/each}
    </span>
    <span class="ref-description">
      <span class="app-label">{item.name}</span>
      <span class="quiet">
        {item.children.length}
        {item.children.length === 1 ? 'item' : 'items'}
      </span>
    </span>
  </button>
  <div class="tile-actions">
    <Menu label={'Manage ' + item.name} items={actions} />
  </div>
</div>
