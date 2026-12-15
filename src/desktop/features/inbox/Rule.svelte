<script lang="ts">
  import Selector from '../../components/Selector.svelte'
  import { modes, currentRule } from './inbox'
  import type { Session } from '../../state/session.svelte'

  let {
    m,
    source = 'desktop',
    category,
    label,
  }: { m: Session; source?: string; category: string; label: string } = $props()
</script>

<Selector
  {label}
  value={currentRule(m, source, category)}
  options={modes}
  disabled={m.busy}
  onChange={(mode) => m.saveEvent('set_rule', { source, category, mode })}
/>
