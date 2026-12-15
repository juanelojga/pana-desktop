import { useLayoutEffect, useRef } from 'preact/hooks'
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

export function Menu({ label, items, icon = 'more-horizontal', children, ...attrs }) {
  const ref = useRef()
  const current = useRef()
  current.current = items
  useLayoutEffect(() => {
    const el = ref.current
    const api = PanaMenu.attach(el, items, (value) =>
      current.current.find((i) => (i.value || i.label) === value)?.run(),
    )
    // Chromium can restore focus during hidePopover(). Reopening the trigger's
    // hint synchronously while the menu is closing throws InvalidStateError.
    el.addEventListener('focusin', (event) => {
      if (el.getAttribute('aria-expanded') === 'true') event.stopImmediatePropagation()
    })
    const tip = !children && PanaTooltip.attach(el, label)
    return () => {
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

export function contextProps(items) {
  function open(target, x, y) {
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
  }
  return {
    onContextMenu(e) {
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
