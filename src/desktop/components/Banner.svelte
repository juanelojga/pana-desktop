<script lang="ts">
  import Icon from './Icon.svelte'
  import type { Snippet } from 'svelte'

  let {
    title,
    children,
    error = false,
  }: { title: string; children?: Snippet; error?: boolean } = $props()
</script>

<div class="pana-banner-frame" role={error ? 'alert' : 'status'}>
  <div class={'pana-banner pana-banner--' + (error ? 'error' : 'info')}>
    <div class="pana-banner__icon-wrap" aria-hidden="true">
      <span class="pana-banner__icon">
        <Icon name={error ? 'alert-02' : 'information-circle'} size="lg" />
      </span>
    </div>
    <div class="pana-banner__content">
      <div class="pana-banner__title">{title}</div>
      {#if children}
        <div class="pana-banner__description">
          {@render children?.()}
        </div>
      {/if}
    </div>
  </div>
</div>
