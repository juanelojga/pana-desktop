<script lang="ts">
  import Pending from './Pending.svelte'
  import Button from './components/Button.svelte'
  import Banner from './components/Banner.svelte'
  import Problem from './components/Problem.svelte'
  import Loading from './components/Loading.svelte'
  import Favorites from './features/library/Favorites.svelte'
  import Library from './features/library/Library.svelte'
  import Home from './features/home/Home.svelte'
  import InboxButton from './features/inbox/InboxButton.svelte'
  import Side from './features/inbox/Side.svelte'
  import Priority from './features/inbox/Priority.svelte'
  import Views from './features/desks/Views.svelte'
  import DeskDialogs from './features/desks/DeskDialogs.svelte'
  import Desks from './features/desks/Desks.svelte'
  import { onMount, untrack } from 'svelte'
  import { Session } from './state/session.svelte'
  import type { DesktopSDK } from './types/sdk'

  let { sdk }: { sdk: DesktopSDK } = $props()
  const m = new Session(untrack(() => sdk))
  onMount(() => m.connect())
</script>

{#if !m.data}
  {#if m.error}
    <main class="loading">
      <Problem {m} />
    </main>
  {:else}
    <Loading />
  {/if}
{:else}
  {@const home = m.view === 'home'}
  <div class={'shell' + (m.wide && m.side ? ' with-panel' : '') + (home ? ' home' : '')}>
    <header class="desktop-tools">
      <Views {m} />
      <div class="inbox-action">
        <InboxButton {m} />
      </div>
    </header>
    <Favorites {m} />
    <main class="workspace">
      {#if !m.modal && !m.side}
        <Problem {m} />
      {/if}
      <Pending {m} />
      {#if m.notice}
        <Banner title={m.notice}>
          <Button small onclick={() => m.update({ notice: null })}>Dismiss</Button>
        </Banner>
      {/if}
      {#if home}
        <Home {m} />
      {:else if m.view === 'library'}
        <Library {m} />
      {:else}
        <Desks {m} />
      {/if}
    </main>
    <Side {m} />
    <Priority {m} />
    <DeskDialogs {m} />
  </div>
{/if}
