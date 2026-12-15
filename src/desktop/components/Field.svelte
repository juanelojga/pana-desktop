<script lang="ts">
  import Icon from './Icon.svelte'
  import { onMount } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'

  let { label, icon, id, ...input }: { label?: string; icon?: string } & HTMLInputAttributes =
    $props()
  let ref: HTMLElement
  onMount(() => {
    PanaTextInput.attach(ref)
  })
</script>

<div class="pana-field">
  {#if label}
    <div class="pana-field__labels">
      <label for={id} class="pana-field__label">
        {label}
      </label>
    </div>
  {/if}
  <div class="pana-text-input" bind:this={ref}>
    {#if icon}
      <Icon name={icon} />
    {/if}
    <input {id} class="pana-text-input__input" {...input} />
  </div>
</div>
