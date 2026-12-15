import { useLayoutEffect, useRef, useId } from 'preact/hooks'
import extras from '../icons.json'

export function Icon({ name, size = 'sm' }) {
  // Only static, vendored path data is used for markup.
  const paths = window.PanaIcons.paths
  const value = Object.hasOwn(paths, name)
    ? paths[name]
    : Object.hasOwn(extras, name)
      ? extras[name]
      : paths['grid-view']
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      class={'pana-icon pana-icon--' + size}
      data-icon={name}
      dangerouslySetInnerHTML={{ __html: value }}
    />
  )
}

export function Button({ icon, variant = 'secondary', small = false, children, ...props }) {
  return (
    <button
      type="button"
      class={'pana-button pana-button--' + variant + (small ? ' pana-button--sm' : '')}
      {...props}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

export function Tool({ icon, label, ...props }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const tip = PanaTooltip.attach(ref.current, label)
    return () => {
      tip.hide()
      tip.el?.remove()
    }
  }, [])
  useLayoutEffect(() => {
    ref.current._panaTooltip?.setText(label)
  }, [label])
  return (
    <button
      type="button"
      class="pana-button pana-button--ghost pana-icon-button"
      ref={ref}
      aria-label={label}
      {...props}
    >
      <Icon name={icon} />
    </button>
  )
}

export function Empty({ icon = 'grid-view', title, children, actions, art }) {
  return (
    <div class={'pana-empty-state' + (art ? '' : ' pana-empty-state--compact')}>
      {art || (
        <div class="pana-empty-state__icon" aria-hidden="true">
          <Icon name={icon} size="lg" />
        </div>
      )}
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">{title}</h3>
        <p class="pana-empty-state__description">{children}</p>
      </div>
      {actions && <div class="pana-empty-state__actions">{actions}</div>}
    </div>
  )
}

export function Banner({ title, children, error = false }) {
  return (
    <div class="pana-banner-frame" role={error ? 'alert' : 'status'}>
      <div class={'pana-banner pana-banner--' + (error ? 'error' : 'info')}>
        <div class="pana-banner__icon-wrap" aria-hidden="true">
          <span class="pana-banner__icon">
            <Icon name={error ? 'alert-02' : 'information-circle'} size="lg" />
          </span>
        </div>
        <div class="pana-banner__content">
          <div class="pana-banner__title">{title}</div>
          {children && <div class="pana-banner__description">{children}</div>}
        </div>
      </div>
    </div>
  )
}

export function Problem({ m }) {
  if (m.busy && m.device.outbox && !m.error)
    return (
      <div class="saving quiet" role="status">
        Saving changes…
      </div>
    )
  if (!m.error) return null
  return (
    <Banner title={m.error.message} error>
      {m.error.retry && (
        <Button small onClick={m.error.retry}>
          Try again
        </Button>
      )}
    </Banner>
  )
}

export function Field({ label, icon, id, ...input }) {
  const ref = useRef()
  useLayoutEffect(() => {
    PanaTextInput.attach(ref.current)
  }, [])
  return (
    <div class="pana-field">
      {label && (
        <div class="pana-field__labels">
          <label for={id} class="pana-field__label">
            {label}
          </label>
        </div>
      )}
      <div class="pana-text-input" ref={ref}>
        {icon && <Icon name={icon} />}
        <input id={id} class="pana-text-input__input" {...input} />
      </div>
    </div>
  )
}

export function Loading() {
  return (
    <div class="loading" aria-busy="true" aria-label="Loading desktop">
      {[1, 2, 3].map((i) => (
        <div
          class="pana-skeleton"
          aria-hidden="true"
          style={{ '--pana-skeleton-height': '64px', '--pana-skeleton-index': i }}
        />
      ))}
    </div>
  )
}

// PanaMenu places a fixed popover on open. The rail can become a dock
// while it is already open, or move its trigger during a scroll.
function followMenu(trigger, api) {
  const layer = api.el
  const list = layer.querySelector('[role="menu"]')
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

export function Menu({ label, items, icon = 'more-horizontal', children, ...attrs }) {
  const ref = useRef()
  const current = useRef()
  const follower = useRef()
  current.current = items
  useLayoutEffect(() => {
    const el = ref.current
    const api = PanaMenu.attach(el, items, (value) =>
      current.current.find((i) => (i.value || i.label) === value)?.run(),
    )
    el.closest('dialog')?.appendChild(api.el)
    // Chromium can restore focus during hidePopover(). Reopening the trigger's
    // hint synchronously while the menu is closing throws InvalidStateError.
    el.addEventListener('focusin', (event) => {
      if (el.getAttribute('aria-expanded') === 'true') event.stopImmediatePropagation()
    })
    const tip = !children && PanaTooltip.attach(el, label)
    follower.current = followMenu(el, api)
    return () => {
      follower.current.stop()
      api.close(false)
      api.el.remove()
      if (tip) {
        tip.hide()
        tip.el.remove()
      }
    }
  }, [])
  useLayoutEffect(() => {
    ref.current._panaMenu.setItems(items)
  }, [JSON.stringify(items)])
  // A status banner can move the trigger without resizing it or the page.
  useLayoutEffect(() => {
    follower.current.position()
  })
  return (
    <button
      ref={ref}
      type="button"
      class={'pana-button pana-button--ghost' + (!children ? ' pana-icon-button' : '')}
      aria-label={label}
      {...attrs}
    >
      {children}
      <Icon name={icon} />
    </button>
  )
}

const gestures = new WeakMap()
function endHold(el, canceled = false) {
  const hold = gestures.get(el)
  if (hold) {
    clearTimeout(hold.timer)
    delete el.dataset.holding
    if (canceled) hold.suppress = true
  }
}

export function contextProps(items) {
  function open(target, x, y) {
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
      menu.querySelector('[role=menuitem]')?.focus({ preventScroll: true })
    }
  }
  return {
    onPointerDown(e) {
      const el = e.currentTarget
      endHold(el)
      gestures.delete(el)
      if (e.pointerType === 'mouse' || e.button !== 0 || !e.isPrimary) return
      const { clientX: x, clientY: y } = e
      el.dataset.holding = 'yes'
      const hold = { x, y }
      hold.timer = setTimeout(() => {
        endHold(el, true)
        open(el, x, y)
      }, 500)
      gestures.set(el, hold)
    },
    onPointerMove(e) {
      const el = e.currentTarget
      const hold = gestures.get(el)
      if (hold && Math.hypot(hold.x - e.clientX, hold.y - e.clientY) > 8) endHold(el, true)
    },
    onPointerCancel(e) {
      endHold(e.currentTarget, true)
    },
    onPointerUp(e) {
      endHold(e.currentTarget)
    },
    onClickCapture(e) {
      if (e.detail && gestures.get(e.currentTarget)?.suppress) {
        e.preventDefault()
        e.stopImmediatePropagation()
        gestures.delete(e.currentTarget)
      }
    },
    onContextMenu(e) {
      if (gestures.get(e.currentTarget)?.suppress && e.pointerType !== 'mouse')
        return e.preventDefault()
      endHold(e.currentTarget, true)
      e.preventDefault()
      open(e.currentTarget, e.clientX, e.clientY)
    },
    onKeyDown(e) {
      if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
        const r = e.currentTarget.getBoundingClientRect()
        e.preventDefault()
        open(e.currentTarget, r.left + 16, r.top + r.height / 2)
      }
    },
  }
}

export function Panel({ m, title, children, form = false, onDismiss, wide = false }) {
  const ref = useRef()
  const dismiss = useRef()
  dismiss.current = onDismiss || (() => m.show(null))
  // Keep one native modal mounted through rotation and content changes.
  const mobile = useRef(PanaSheet.compact.matches).current
  const api = mobile ? PanaSheet : PanaDialog
  useLayoutEffect(() => {
    const el = ref.current
    const opener = m.opener
    const changed = (e) => {
      if (e.target === el && !e.detail.open) dismiss.current()
    }
    el.addEventListener('pana-open-change', changed)
    api.open(el, opener)
    return () => {
      const ctx = el.querySelector('.pana-context-menu')
      if (ctx) {
        PanaContextMenu.close()
        document.body.appendChild(ctx)
      }
      el.removeEventListener('pana-open-change', changed)
      if (el.open) api.close(el)
      requestAnimationFrame(() => {
        if (document.querySelector('dialog[open]')) return
        const target =
          opener?.isConnected && opener.getClientRects().length && !opener.disabled
            ? opener
            : (opener?.hasAttribute('data-overflow-indicator') &&
                document.querySelector('[data-overflow-indicator]:not([hidden])')) ||
              document.querySelector('[aria-label="Manage favorites"]') ||
              document.querySelector('main h1')
        target?.focus({ preventScroll: true })
      })
    }
  }, [])
  const close = (
    <button
      type="button"
      class="pana-button pana-button--ghost pana-icon-button"
      aria-label="Close"
      onClick={() => api.close(ref.current)}
    >
      <Icon name="cancel-01" />
    </button>
  )
  const props = { ref, 'aria-label': title, 'data-purpose': form ? 'form' : undefined }
  const content = (
    <div class="panel-content">
      <Problem m={m} />
      {children}
    </div>
  )
  return mobile ? (
    <dialog class="pana-bottom-sheet" data-height="hug" {...props}>
      <div class="pana-bottom-sheet__panel">
        <div class="pana-bottom-sheet__handle" aria-hidden="true" />
        <div class="pana-bottom-sheet__header">
          <h2 class="pana-bottom-sheet__title">{title}</h2>
          {close}
        </div>
        <div class="pana-bottom-sheet__body">{content}</div>
      </div>
    </dialog>
  ) : (
    <dialog class={'pana-dialog' + (wide ? ' wide' : '')} {...props}>
      <div class="pana-dialog__header">
        <div class="pana-dialog__titles">
          <h2 class="pana-dialog__title">{title}</h2>
        </div>
        <div class="pana-dialog__actions">{close}</div>
      </div>
      <div class="pana-dialog__content">{content}</div>
    </dialog>
  )
}

export function Group({ label, children, helper }) {
  const id = useId()
  return (
    <section class="pana-group" aria-labelledby={id}>
      <h3 class="pana-group__label" id={id}>
        {label}
      </h3>
      <div class="pana-group__card">{children}</div>
      {helper && <p class="pana-group__helper">{helper}</p>}
    </section>
  )
}

export function Switch({ label, checked, onChange, disabled = false }) {
  return (
    <label class="pana-group__row">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        class="pana-switch"
        checked={!!checked}
        disabled={disabled}
        onChange={(e) => {
          const next = e.currentTarget.checked
          e.currentTarget.checked = !!checked
          onChange(next)
        }}
      />
    </label>
  )
}

export function Selector({ label, options, value, onChange, disabled }) {
  const id = useId()
  const ref = useRef()
  const current = useRef()
  current.current = { onChange, value }
  const prepared = JSON.stringify(options)
  useLayoutEffect(() => {
    const el = ref.current
    const api = PanaSelector.attach(el, options, value, (next) => {
      api.setValue(current.current.value)
      current.current.onChange(next)
    })
    el.closest('dialog')?.appendChild(api.el)
    return () => {
      api.close(false)
      api.el.remove()
    }
  }, [prepared])
  useLayoutEffect(() => {
    ref.current._panaSelector.setValue(value)
  }, [value, prepared])
  return (
    <div class="pana-group__row choice">
      <label for={id}>{label}</label>
      <div class="pana-selector">
        <button
          key={prepared}
          ref={ref}
          id={id}
          class="pana-selector__value"
          type="button"
          role="combobox"
          aria-label={label}
          aria-disabled={disabled ? 'true' : 'false'}
        >
          <span />
        </button>
        <Icon name="arrow-down-01" />
      </div>
    </div>
  )
}
