<script lang="ts">
  import Icon from '../../components/Icon.svelte'
  import type { Trick } from '../../types/workspace'

  let { app }: { app?: Pick<Trick, 'icon'> | null } = $props()
</script>

<span class="emblem" aria-hidden="true">
  <Icon name={app?.icon || 'square-lock-02'} size="lg" />
</span>
