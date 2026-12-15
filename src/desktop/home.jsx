import { useEffect, useState } from 'preact/hooks'
import { Button, Empty, Icon, Tool } from './ui'
import { Launch, pins } from './library'
import './home.css'

const clock = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const calendar = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer
    function tick() {
      clearTimeout(timer)
      const date = new Date()
      setNow(date)
      timer = setTimeout(tick, 60000 - (date.getTime() % 60000))
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return (
    <time class="home-clock" dateTime={now.toISOString()}>
      <span>{calendar.format(now)}</span>
      <strong>{clock.format(now)}</strong>
    </time>
  )
}

export function Home({ m }) {
  const ids = pins(m)
  const choose = () => m.visit('library', null, null, { editing: true })
  return (
    <section class="home-scene">
      <Clock />
      <div class="home-tray">
        <div class="bar">
          <h1 tabIndex="-1">
            <Icon name="star" /> Favorites
          </h1>
          {ids.length > 0 && (
            <div class="actions">
              <Tool icon="add-01" label="Add favorites" onClick={choose} />
              <Tool
                icon="filter-horizontal"
                label="Manage favorites"
                onClick={() => m.show({ type: 'favorites' })}
              />
            </div>
          )}
        </div>
        {ids.length ? (
          <nav class="home-pins" aria-label="Favorites">
            {ids.map((id) => (
              <Launch m={m} key={id} id={id} />
            ))}
          </nav>
        ) : (
          <Empty
            title="Make this space yours"
            icon="pin"
            actions={<Button onClick={choose}>Choose tricks</Button>}
          >
            Pin your favorite tricks to open them here.
          </Empty>
        )}
      </div>
    </section>
  )
}
