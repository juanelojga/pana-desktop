<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Empty from '../../components/Empty.svelte'
  import Group from '../../components/Group.svelte'
  import Emblem from '../library/Emblem.svelte'
  import Rule from './Rule.svelte'
  import { pins, appActions } from '../library/library'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const app = $derived(m.app(m.sideSource))
</script>

{#if !app}
  <Empty title="Unavailable">Check whether this trick is still installed.</Empty>
{:else}
  {@const source = 'app:' + app.id}
  {@const pin = pins(m).includes(app.id) ? 'Unpin' : 'Pin to favorites'}
  <div class="bar wrap">
    <Emblem {app} />
    <Button
      small
      onclick={() =>
        appActions(m, app.id)
          .find((x) => x.label === pin)
          ?.run()}
    >
      {pin}
    </Button>
  </div>
  <Group
    label="Desktop activity"
    helper="Listing changes include a new name or icon. Card updates report the result of your requests to Pana."
  >
    <Rule {m} {source} category="listing" label="Listing changes" />
    <Rule {m} {source} category="cards" label="Card updates" />
  </Group>
  <p class="quiet">
    No direct updates from this trick are available here. Check existing reminders in Pana.
  </p>
{/if}
