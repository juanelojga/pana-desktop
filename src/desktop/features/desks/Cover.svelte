<script lang="ts">
  import { covers } from './desks'
  import type { Desk } from '../../types/desk'

  let { desk, small }: { desk: Pick<Desk, 'name' | 'subtitle' | 'cover'>; small?: boolean } =
    $props()
  const art = $derived(covers[desk.cover])
  const Heading = $derived(small ? 'span' : 'h1')
</script>

<div class={'cover' + (small ? ' mini' : '')}>
  {#if art}
    <img
      src={art}
      alt=""
      onerror={(e) => {
        e.currentTarget.setAttribute('hidden', '')
      }}
    />
  {/if}
  <div class="cover-copy">
    <svelte:element this={Heading} class="cover-name" tabindex={small ? undefined : -1}>
      {desk.name}
    </svelte:element>
    {#if desk.subtitle}
      <p>{desk.subtitle}</p>
    {/if}
  </div>
</div>
