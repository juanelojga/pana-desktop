import { useLayoutEffect, useRef } from 'preact/hooks'
import { Banner, Group, Switch, Icon } from './ui'
import { denied, defaultHours, changeDelivery } from './delivery'

function Time({ label, value, onChange, id }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current
    if (!el.panaTimeInput) PanaTimeInput.setup(el)
    el.panaTimeInput.set(value, true)
  }, [value])
  return (
    <div class="pana-field">
      <div class="pana-field__labels">
        <label class="pana-field__label" for={id}>
          {label}
        </label>
      </div>
      <div ref={ref} class="pana-text-input pana-time-input" data-value={value}>
        <Icon name="clock-01" />
        <input
          id={id}
          class="pana-text-input__input"
          autoComplete="off"
          onChange={() => {
            const control = ref.current.panaTimeInput
            const next = control.get()
            if (next) onChange(next)
            else control.set(value, true)
          }}
        />
      </div>
    </div>
  )
}

export function DeliverySettings({ m }) {
  const d = { ...defaultHours, ...m.device }
  const change = (key) => (value) => changeDelivery(m, { [key]: value })
  return (
    <>
      {denied() && (
        <Banner title="Notifications are blocked">
          Allow notifications in your device settings to see priority banners. Your inbox still works.
        </Banner>
      )}
      <Group
        label="This device"
        helper="Banners appear only while Desktop is open. Your device may silence audio."
      >
        <Switch label="Priority banners" checked={d.banners} onChange={change('banners')} />
        <Switch label="Show unread count" checked={d.count !== false} onChange={change('count')} />
        <Switch label="Play sound" checked={d.sound} onChange={change('sound')} />
        <Switch label="Show details" checked={d.details} onChange={change('details')} />
        <Switch label="Quiet hours" checked={d.quiet} onChange={change('quiet')} />
        {d.quiet && (
          <div class="pana-group__row wrap">
            <Time id="from" label="From" value={d.quietStart} onChange={change('quietStart')} />
            <Time id="until" label="Until" value={d.quietEnd} onChange={change('quietEnd')} />
          </div>
        )}
      </Group>
      {d.quiet && (
        <p class="quiet">Uses this device’s local time. Matching times silence banners all day.</p>
      )}
      <div class="example" role="group" aria-label="Preview">
        <div class="bar">
          <strong>Preview</strong>
          <span class="quiet">{!d.banners ? 'Banners off' : d.sound ? 'Sound on' : 'Silent'}</span>
        </div>
        <Banner title={d.details ? 'Example library' : 'New priority update'}>
          {d.details ? 'An example listing changed.' : 'Open Desktop to see details.'}
        </Banner>
      </div>
    </>
  )
}
