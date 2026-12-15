<script lang="ts">
  import { clock, calendar } from './home'
  import { onMount } from 'svelte'
  let now = $state(new Date())
  onMount(() => {
    let timer: number
    function tick() {
      clearTimeout(timer)
      const date = new Date()
      now = date
      timer = setTimeout(tick, 60000 - (date.getTime() % 60000))
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  })
</script>

<time class="home-clock" datetime={now.toISOString()}>
  <span>{calendar.format(now)}</span>
  <strong>{clock.format(now)}</strong>
</time>
