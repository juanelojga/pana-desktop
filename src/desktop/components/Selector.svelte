<script lang="ts">
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'

  let {
    label,
    options,
    value,
    onChange,
    disabled,
  }: {
    label: string
    options: { label: string; value: string }[]
    value: string
    onChange: (v: string) => void
    disabled?: boolean
  } = $props()
  const id = $props.id()
  let ref: HTMLButtonElement
  let api: ReturnType<typeof PanaSelector.attach>
  onMount(() => {
    const el = ref
    api = PanaSelector.attach(el, options, value, (next) => {
      api.setValue(value)
      onChange(next)
    })
    el.closest('dialog')?.appendChild(api.el)
    return () => {
      api.close(false)
      api.el.remove()
    }
  })
  $effect(() => {
    api.setValue(value)
  })
</script>

<div class="pana-group__row choice">
  <label for={id}>{label}</label>
  <div class="pana-selector">
    <button
      bind:this={ref}
      {id}
      class="pana-selector__value"
      type="button"
      role="combobox"
      aria-expanded="false"
      aria-controls={id + '-options'}
      aria-label={label}
      aria-disabled={disabled ? 'true' : 'false'}
    >
      <span></span>
    </button>
    <Icon name="arrow-down-01" />
  </div>
</div>
