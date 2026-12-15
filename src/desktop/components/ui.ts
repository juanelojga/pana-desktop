import type { HTMLButtonAttributes } from 'svelte/elements'

export function followMenu(trigger: HTMLElement, api: MenuAPI) {
  const layer = api.el
  const list = layer.querySelector<HTMLElement>('[role="menu"]')!
  let cleanup = () => {}
  function position() {
    if (!api.isOpen()) return
    const rect = trigger.getBoundingClientRect()
    const edge = 8,
      gap = 4
    if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight) return api.close(false)
    const below = innerHeight - rect.bottom - gap - edge
    const above = rect.top - gap - edge
    const flip = below < list.scrollHeight && above > below
    list.style.maxHeight = Math.max(0, flip ? above : below) + 'px'
    const x = Math.max(edge, Math.min(rect.left, innerWidth - layer.offsetWidth - edge))
    layer.dataset.side = flip ? 'above' : 'below'
    layer.style.left = x + 'px'
    layer.style.top = (flip ? rect.top - gap - layer.offsetHeight : rect.bottom + gap) + 'px'
  }
  function toggle() {
    cleanup()
    if (!api.isOpen()) return
    const observer = new ResizeObserver(position)
    observer.observe(trigger)
    observer.observe(document.body)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    position()
    cleanup = () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      list.style.maxHeight = ''
    }
  }
  layer.addEventListener('toggle', toggle)
  return {
    position,
    stop() {
      layer.removeEventListener('toggle', toggle)
      cleanup()
    },
  }
}

interface Hold {
  x: number
  y: number
  timer?: number
  suppress?: boolean
}
const gestures = new WeakMap<HTMLElement, Hold>()

function endHold(el: HTMLElement, canceled = false) {
  const hold = gestures.get(el)
  if (hold) {
    clearTimeout(hold.timer)
    delete el.dataset.holding
    if (canceled) hold.suppress = true
  }
}

export function contextProps(items: MenuItem[]): HTMLButtonAttributes {
  function open(target: HTMLButtonElement, x: number, y: number) {
    if (!target.isConnected || target.disabled || !items.length) return
    target.focus({ preventScroll: true })
    PanaContextMenu.open(
      target,
      items,
      (_, item) => {
        target.focus({ preventScroll: true })
        item.run()
      },
      x,
      y,
    )
    const dialog = target.closest('dialog')
    const menu = document.querySelector('.pana-context-menu')
    if (dialog && menu) {
      dialog.appendChild(menu)
      menu.querySelector<HTMLElement>('[role=menuitem]')?.focus({ preventScroll: true })
    }
  }
  return {
    onpointerdown(e) {
      const el = e.currentTarget
      endHold(el)
      gestures.delete(el)
      if (e.pointerType === 'mouse' || e.button !== 0 || !e.isPrimary) return
      const { clientX: x, clientY: y } = e
      el.dataset.holding = 'yes'
      const hold: Hold = { x, y }
      hold.timer = setTimeout(() => {
        endHold(el, true)
        open(el, x, y)
      }, 500)
      gestures.set(el, hold)
    },
    onpointermove(e) {
      const el = e.currentTarget
      const hold = gestures.get(el)
      if (hold && Math.hypot(hold.x - e.clientX, hold.y - e.clientY) > 8) endHold(el, true)
    },
    onpointercancel(e) {
      endHold(e.currentTarget, true)
    },
    onpointerup(e) {
      endHold(e.currentTarget)
    },
    onclickcapture(e) {
      if (e.detail && gestures.get(e.currentTarget)?.suppress) {
        e.preventDefault()
        e.stopImmediatePropagation()
        gestures.delete(e.currentTarget)
      }
    },
    oncontextmenu(e) {
      if (
        gestures.get(e.currentTarget)?.suppress &&
        (!('pointerType' in e) || e.pointerType !== 'mouse')
      )
        return e.preventDefault()
      endHold(e.currentTarget, true)
      e.preventDefault()
      open(e.currentTarget, e.clientX, e.clientY)
    },
    onkeydown(e) {
      if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
        const r = e.currentTarget.getBoundingClientRect()
        e.preventDefault()
        open(e.currentTarget, r.left + 16, r.top + r.height / 2)
      }
    },
  }
}
