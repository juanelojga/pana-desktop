<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from '../../components/Icon.svelte'

  let {
    title,
    icon,
    controls,
    children,
    footer,
  }: {
    title: string
    icon: string
    controls?: Snippet
    children: Snippet
    footer?: Snippet
  } = $props()
</script>

<section class="home-tray home-widget" aria-label={title}>
  <div class="bar wrap">
    <h2 class="actions" tabindex="-1">
      <span class="widget-icon"><Icon name={icon} size="md" /></span>
      {title}
    </h2>
    {@render controls?.()}
  </div>
  {@render children()}
  {#if footer}
    <div class="widget-footer">{@render footer()}</div>
  {/if}
</section>
