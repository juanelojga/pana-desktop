<script lang="ts">
  import Icon from './Icon.svelte'
  import { followMenu } from './ui'
  import { onMount, type Snippet } from 'svelte'
  import type { MenuItem } from '../types/workspace'
  import type { HTMLButtonAttributes } from 'svelte/elements'

  let {
    label,
    items,
    icon = 'more-horizontal',
    children,
    ...attrs
  }: {
    label: string
    items: MenuItem[]
    icon?: string
    children?: Snippet
  } & HTMLButtonAttributes = $props()
  let follower: ReturnType<typeof followMenu>
  let api: MenuAPI
  let previous = ''
  let ref: HTMLButtonElement
  onMount(() => {
    const el = ref
    api = PanaMenu.attach(el, items, (value) =>
      items.find((i) => (i.value || i.label) === value)?.run(),
    )
    el.closest('dialog')?.appendChild(api.el)
    // Chromium can restore focus during hidePopover(). Reopening the trigger's
    // hint synchronously while the menu is closing throws InvalidStateError.
    el.addEventListener('focusin', (event) => {
      if (el.getAttribute('aria-expanded') === 'true') event.stopImmediatePropagation()
    })
    const tip = !children && PanaTooltip.attach(el, label)
    follower = followMenu(el, api)
    return () => {
      follower.stop()
      api.close(false)
      api.el.remove()
      if (tip) {
        tip.hide()
        tip.el.remove()
      }
    }
  })
  $effect(() => {
    const key = JSON.stringify(items)
    if (previous && previous !== key) api.setItems(items)
    previous = key
    follower.position()
  })
</script>

<button
  bind:this={ref}
  type="button"
  class={'pana-button pana-button--ghost' + (!children ? ' pana-icon-button' : '')}
  aria-label={label}
  {...attrs}
>
  {@render children?.()}
  <Icon name={icon} />
</button>
