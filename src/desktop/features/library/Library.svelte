<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Tool from '../../components/Tool.svelte'
  import Empty from '../../components/Empty.svelte'
  import Field from '../../components/Field.svelte'
  import Menu from '../../components/Menu.svelte'
  import Launch from './Launch.svelte'
  import TilePattern from './TilePattern.svelte'
  import welcome from '../../desk.svg'
  import { pins, appActions } from './library'
  import { trickArt } from './trick-art'
  import { placement } from '../../services/workspace'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const list = $derived(m.workspace.library)
  const matches = $derived(
    list.filter(
      (app) =>
        (!m.unplaced || !m.workspace.desks.some((d) => placement(d, 't:' + app.id))) &&
        app.name.toLocaleLowerCase().includes(m.query.trim().toLocaleLowerCase()),
    ),
  )
  const sync = () => m.ask({ sync: true })
</script>

<section class="library">
  <div class={list.length ? 'library-head' : 'bar'}>
    <div class="library-title">
      <h1 tabindex="-1" id="all-tricks">All tricks</h1>
      {#if list.length > 0}
        <span>{list.length} installed</span>
      {/if}
    </div>
    {#if list.length > 0}
      <div class="library-filter">
        <Field
          type="search"
          aria-label="Search tricks"
          placeholder="Search tricks"
          icon="search-01"
          value={m.query}
          oninput={(e) => m.update({ query: e.currentTarget.value })}
          onkeydown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              m.update({ query: '' })
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              document.querySelector<HTMLElement>('.tiles .launch')?.focus()
            }
          }}
        />
        <Button
          aria-pressed={!!m.unplaced}
          variant={m.unplaced ? 'primary' : 'secondary'}
          onclick={() => m.update({ unplaced: !m.unplaced })}
        >
          Unplaced
        </Button>
      </div>
    {/if}
    {#if list.length > 0}
      <div class="actions">
        <Tool label="Refresh tricks with Pana" icon="refresh-01" onclick={sync} />
        <Button
          variant="ghost"
          aria-pressed={m.editing}
          onclick={() => m.update({ editing: !m.editing })}
        >
          {m.editing ? 'Done' : 'Edit'}
        </Button>
      </div>
    {/if}
  </div>
  {#if m.editing || !list.length}
    <Button variant="ghost" onclick={() => m.visit({ view: 'list' })}>Manage desks</Button>
  {/if}
  {#if !list.length}
    <div class="onboard">
      <Empty title="Welcome to your desk">
        Ask Pana to bring your installed tricks here, then pin the ones you use most.
        {#snippet art()}
          <div class="pana-empty-state__art">
            <img src={welcome} width="360" height="200" alt="" />
          </div>
        {/snippet}
        {#snippet actions()}
          <Button variant="primary" icon="grid-view" disabled={m.busy} onclick={sync}>
            Get my tricks
          </Button>
        {/snippet}
      </Empty>
    </div>
  {:else if matches.length}
    <div class="tiles">
      {#each matches as app (app.id)}
        {@const art = trickArt(app)}
        <div
          class="tile"
          style:--tile-tint={art.style['--tile-tint']}
          style:--tile-ink={art.style['--tile-ink']}
          data-long={app.name.length > 12 || undefined}
        >
          <TilePattern pattern={art.pattern} />
          <Launch {m} id={app.id} {art} />
          <div class="tile-actions">
            <Menu label={'Manage ' + app.name} items={appActions(m, app.id)} />
          </div>
          {#if m.editing}
            <Button variant="ghost" small onclick={() => appActions(m, app.id)[1].run()}>
              {pins(m).includes(app.id) ? 'Unpin' : 'Pin'}
            </Button>
          {/if}
        </div>
      {/each}
    </div>
  {:else}
    <Empty title="No matches" icon="search-01">
      Try a different trick name.
      {#snippet actions()}
        <Button onclick={() => m.update({ query: '', unplaced: false })}>Clear search</Button>
      {/snippet}
    </Empty>
  {/if}
</section>
