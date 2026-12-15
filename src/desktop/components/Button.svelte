<script lang="ts">
  import Icon from './Icon.svelte'
  import type { Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'

  let {
    icon,
    variant = 'secondary',
    small = false,
    children,
    ...props
  }: {
    icon?: string
    variant?: string
    small?: boolean
    children?: Snippet
  } & HTMLButtonAttributes = $props()
</script>

<button
  type="button"
  class={'pana-button pana-button--' + variant + (small ? ' pana-button--sm' : '')}
  {...props}
>
  {#if icon}
    <Icon name={icon} />
  {/if}
  {@render children?.()}
</button>
