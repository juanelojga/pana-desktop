<script lang="ts">
  let {
    label,
    checked,
    onChange,
    disabled = false,
  }: {
    label: string
    checked?: boolean
    onChange: (v: boolean) => void
    disabled?: boolean
  } = $props()
</script>

<label class="pana-group__row">
  <span>{label}</span>
  <input
    type="checkbox"
    role="switch"
    class="pana-switch"
    checked={!!checked}
    {disabled}
    onchange={(e) => {
      const next = e.currentTarget.checked
      e.currentTarget.checked = !!checked
      onChange(next)
    }}
  />
</label>
