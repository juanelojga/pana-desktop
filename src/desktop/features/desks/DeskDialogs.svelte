<script lang="ts">
  import Panel from '../../components/Panel.svelte'
  import LaunchOptions from '../library/LaunchOptions.svelte'
  import ArrangeDialog from './ArrangeDialog.svelte'
  import NameForm from './NameForm.svelte'
  import Place from './Place.svelte'
  import Picker from './Picker.svelte'
  import Conflict from './Conflict.svelte'
  import ReferencePicker from './ReferencePicker.svelte'
  import { member } from './arrange'
  import type { Session } from '../../state/session.svelte'

  let { m }: { m: Session } = $props()
  const modal = $derived(m.modal)

  const desk = $derived(m.desk())
</script>

{#if modal}
  {#if modal.type === 'launch'}
    <LaunchOptions {m} id={modal.id} />
  {:else if modal.type === 'name'}
    <NameForm {m} {modal} />
  {:else if modal.type === 'place'}
    <Place {m} refKey={modal.ref} />
  {:else if modal.type === 'conflict'}
    <Conflict {m} {modal} />
  {:else if desk}
    {#if modal.type === 'picker'}
      <Picker {m} {desk} />
    {:else if modal.type === 'references'}
      <ReferencePicker {m} {desk} />
    {:else if modal.type === 'relink'}
      {@const item = member(desk, modal.item)}
      {#if item && !item.children}
        <ReferencePicker {m} {desk} {item} />
      {:else}
        <Panel {m} title="Unavailable">This placement changed.</Panel>
      {/if}
    {:else if modal.type !== 'favorites'}
      <ArrangeDialog {m} {desk} {modal} />
    {/if}
  {/if}
{/if}
