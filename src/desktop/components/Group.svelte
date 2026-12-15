<script lang="ts">
  import type { Snippet } from 'svelte'

  let { label, children, helper }: { label: string | Snippet; children: Snippet; helper?: string } =
    $props()
  const id = $props.id()
</script>

<section class="pana-group" aria-labelledby={id}>
  <h3 class="pana-group__label" {id}>
    {#if typeof label === 'string'}
      {label}
    {:else}
      {@render label()}
    {/if}
  </h3>
  <div class="pana-group__card">
    {@render children?.()}
  </div>
  {#if helper}
    <p class="pana-group__helper">{helper}</p>
  {/if}
</section>
