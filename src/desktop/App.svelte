<script lang="ts">
  import Pending from './Pending.svelte'
  import Button from './components/Button.svelte'
  import Banner from './components/Banner.svelte'
  import Problem from './components/Problem.svelte'
  import Loading from './components/Loading.svelte'
  import Favorites from './features/library/Favorites.svelte'
  import Configuration from './Configuration.svelte'
  import Home from './features/home/Home.svelte'
  import InboxButton from './features/inbox/InboxButton.svelte'
  import Side from './features/inbox/Side.svelte'
  import Priority from './features/inbox/Priority.svelte'
  import Views from './features/desks/Views.svelte'
  import Desks from './features/desks/Desks.svelte'
  import DeskDialogs from './features/desks/DeskDialogs.svelte'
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
  <div class="shell" class:home class:configuring={m.configuring} class:with-panel={m.wide && !!m.side}>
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
      <Configuration {m} />
      {#if home}
        <Home {m} />
      {:else if !m.configuring}
        <Desks {m} />
      {/if}
    </main>
    <Side {m} />
    <Priority {m} />
    <DeskDialogs {m} />
  </div>
{/if}
