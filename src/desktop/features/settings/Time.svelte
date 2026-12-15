<script lang="ts">
  import Icon from '../../components/Icon.svelte'

  let {
    label,
    value,
    onChange,
    id,
  }: { label: string; value: string; onChange: (v: string) => void; id: string } = $props()
  let ref: HTMLDivElement & {
    panaTimeInput?: { get(): string; set(v: string, silent: boolean): void }
  }
  $effect(() => {
    const el = ref
    if (!el.panaTimeInput) PanaTimeInput.setup(el)
    el.panaTimeInput!.set(value, true)
  })
</script>

<div class="pana-field">
  <div class="pana-field__labels">
    <label class="pana-field__label" for={id}>
      {label}
    </label>
  </div>
  <div bind:this={ref} class="pana-text-input pana-time-input" data-value={value}>
    <Icon name="clock-01" />
    <input
      {id}
      class="pana-text-input__input"
      autocomplete="off"
      onchange={() => {
        const control = ref.panaTimeInput!
        const next = control.get()
        if (next) onChange(next)
        else control.set(value, true)
      }}
    />
  </div>
</div>
