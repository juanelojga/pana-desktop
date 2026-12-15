<script lang="ts">
  import Menu from '../../components/Menu.svelte'
  import Launch from '../library/Launch.svelte'
  import RefTile from './RefTile.svelte'
  import { appActions } from '../library/library'
  import { extraActions } from './arrange'
  import type { Session } from '../../state/session.svelte'
  import type { Desk, Shortcut } from '../../types/desk'
  import type { Stack as StackItem } from '../../types/desk'

  let { m, desk, item, stack }: { m: Session; desk: Desk; item: Shortcut; stack?: StackItem } =
    $props()
  const extra = $derived(extraActions(m, desk, item, stack))
</script>

{#if !item.ref.startsWith('t:')}
  <RefTile {m} {desk} {item} {extra} />
{:else}
  {@const id = item.ref.slice(2)}
  {@const app = m.app(id)}
  {@const actions = [
    ...(app ? appActions(m, id) : []),
    ...extra,
    {
      label: 'Remove from desk',
      run: () => m.edit({ kind: 'remove', desk: desk.id, rev: desk.rev, item: item.id }),
    },
  ]}
  <div class="tile">
    <Launch {m} {id} placement={item.id} {actions} />
    <div class="tile-actions">
      <Menu label={'Manage ' + (app?.name || 'unavailable shortcut')} items={actions} />
    </div>
  </div>
{/if}
