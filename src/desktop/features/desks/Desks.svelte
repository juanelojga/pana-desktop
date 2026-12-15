<script lang="ts">
  import DeskList from './DeskList.svelte'
  import Board from './Board.svelte'
  import Review from './Review.svelte'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
</script>

{#if m.view === 'review'}
  {@const draft = m.draft()}
  {#if draft}
    {#key draft.id}
      <Review {m} {draft} />
    {/key}
  {:else if !(m.busy || m.device.outbox)}
    <DeskList {m} />
  {/if}
{:else}
  {@const desk = m.desk()}
  {#if m.view === 'desk' && desk}
    <Board {m} {desk} />
  {:else}
    <DeskList {m} />
  {/if}
{/if}
