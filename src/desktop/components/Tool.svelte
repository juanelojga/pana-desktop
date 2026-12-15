<script lang="ts">
  import Icon from './Icon.svelte'
  import { onMount } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'

  let { icon, label, ...props }: { icon: string; label: string } & HTMLButtonAttributes = $props()
  let tip: Tooltip
  let ref: HTMLButtonElement
  onMount(() => {
    tip = PanaTooltip.attach(ref, label)
    return () => {
      tip.hide()
      tip.el?.remove()
    }
  })
  $effect(() => {
    tip?.setText(label)
  })
</script>

<button
  type="button"
  class="pana-button pana-button--ghost pana-icon-button"
  bind:this={ref}
  aria-label={label}
  {...props}
>
  <Icon name={icon} />
</button>
