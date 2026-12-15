<script lang="ts">
  import Banner from '../../components/Banner.svelte'
  import Group from '../../components/Group.svelte'
  import Switch from '../../components/Switch.svelte'
  import Time from './Time.svelte'
  import { changeDelivery, defaultHours } from '../../services/delivery'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const d = $derived({ ...defaultHours, ...m.device })
  const change =
    (key: 'banners' | 'count' | 'sound' | 'details' | 'quiet' | 'quietStart' | 'quietEnd') =>
    (value: string | boolean) =>
      changeDelivery(m, { [key]: value })
</script>

{#if m.notificationsBlocked}
  <Banner title="Notifications are blocked">
    Allow notifications in your device settings to see priority banners. Your inbox still works.
  </Banner>
{/if}
<Group
  label="This device"
  helper="Banners appear only while Desktop is open. Your device may silence audio."
>
  <Switch label="Priority banners" checked={d.banners} onChange={change('banners')} />
  <Switch label="Show unread count" checked={d.count !== false} onChange={change('count')} />
  <Switch label="Play sound" checked={d.sound} onChange={change('sound')} />
  <Switch label="Show details" checked={d.details} onChange={change('details')} />
  <Switch label="Quiet hours" checked={d.quiet} onChange={change('quiet')} />
  {#if d.quiet}
    <div class="pana-group__row wrap">
      <Time id="from" label="From" value={d.quietStart} onChange={change('quietStart')} />
      <Time id="until" label="Until" value={d.quietEnd} onChange={change('quietEnd')} />
    </div>
  {/if}
</Group>
{#if d.quiet}
  <p class="quiet">Uses this device’s local time. Matching times silence banners all day.</p>
{/if}
<div class="example" role="group" aria-label="Preview">
  <div class="bar">
    <strong>Preview</strong>
    <span class="quiet">{!d.banners ? 'Banners off' : d.sound ? 'Sound on' : 'Silent'}</span>
  </div>
  <Banner title={d.details ? 'Example library' : 'New priority update'}>
    {d.details ? 'An example listing changed.' : 'Open Desktop to see details.'}
  </Banner>
</div>
