<script lang="ts">
  import extras from '../../icons.json'

  let { name, size = 'sm' }: { name: string; size?: string } = $props()
  // Only trusted paths from the vendored icon sets may reach the SVG.
  const paths = $derived(window.PanaIcons.paths)
  const value = $derived(
    Object.hasOwn(paths, name)
      ? paths[name]
      : Object.hasOwn(extras, name)
        ? (extras as Record<string, string>)[name]
        : paths['grid-view'],
  )
</script>

<svg
  aria-hidden="true"
  viewBox="0 0 24 24"
  fill="none"
  class={'pana-icon pana-icon--' + size}
  data-icon={name}
>
  {@html value}
</svg>
