<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import Group from '../../components/Group.svelte'
  import Emblem from '../library/Emblem.svelte'
  import DeliverySettings from '../settings/DeliverySettings.svelte'
  import Rule from './Rule.svelte'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
</script>

<p class="quiet">
  Choose which new Desktop updates reach your inbox on all devices. Priority appears first.
</p>
<Group label="Desktop">
  <Rule {m} category="library" label="Library changes" />
</Group>
<DeliverySettings {m} />
{#if m.workspace.library.length > 0}
  <section>
    <h3>Tricks</h3>
    <p class="quiet">Choose alerts for listing and card changes in Desktop.</p>
    <div class="source-list">
      {#each m.workspace.library as app (app.id)}
        <button
          class="launch compact"
          aria-label={'Settings for ' + app.name}
          onclick={() => m.openSide('source', app.id)}
        >
          <Emblem {app} />
          <span class="app-label">{app.name}</span>
          <Icon name="arrow-right-01" />
        </button>
      {/each}
    </div>
  </section>
{/if}
