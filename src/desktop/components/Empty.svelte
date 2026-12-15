<script lang="ts">
  import Icon from './Icon.svelte'
  import type { Snippet } from 'svelte'

  let {
    icon = 'grid-view',
    title,
    children,
    actions,
    art,
  }: {
    icon?: string
    title: string
    children: Snippet
    actions?: Snippet
    art?: Snippet
  } = $props()
</script>

<div class={'pana-empty-state' + (art ? '' : ' pana-empty-state--compact')}>
  {#if art}
    {@render art?.()}
  {:else}
    <div class="pana-empty-state__icon" aria-hidden="true">
      <Icon name={icon} size="lg" />
    </div>
  {/if}
  <div class="pana-empty-state__text">
    <h3 class="pana-empty-state__title">{title}</h3>
    <p class="pana-empty-state__description">
      {@render children?.()}
    </p>
  </div>
  {#if actions}
    <div class="pana-empty-state__actions">
      {@render actions?.()}
    </div>
  {/if}
</div>
