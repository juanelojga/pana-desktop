<script lang="ts">
  import Button from '../../components/Button.svelte'
  import Problem from '../../components/Problem.svelte'
  import { onMount } from 'svelte'
  import type { Session } from '../../state/session.svelte'
  import type { Desk } from '../../types/desk'

  let { rev, m, desk }: { rev: number; m: Session; desk: Desk } = $props()
  let ref: HTMLDialogElement
  onMount(() => {
    const el = ref
    const close = () => m.show(null)
    el.addEventListener('close', close)
    PanaDialog.open(el)
    return () => {
      el.removeEventListener('close', close)
      PanaDialog.close(el)
    }
  })
</script>

<dialog
  bind:this={ref}
  role="alertdialog"
  class="pana-dialog pana-dialog--alert"
  aria-labelledby="finish-title"
  aria-describedby="finish-copy"
>
  <div class="pana-dialog__header">
    <div class="pana-dialog__titles">
      <h2 id="finish-title" class="pana-dialog__title">
        Finish {desk.name}?
      </h2>
    </div>
  </div>
  <div class="pana-dialog__content">
    <Problem {m} />
    <p id="finish-copy">
      Archive this desk on all devices. You can restore its items and layout later. Files,
      favorites, installed tricks and routines stay as they are.
    </p>
  </div>
  <div class="pana-dialog__footer">
    <Button autofocus onclick={() => ref.close()} disabled={m.busy}>Cancel</Button>
    <Button
      variant="primary"
      disabled={m.busy}
      onclick={() => m.edit({ kind: 'finish', desk: desk.id, rev, confirmed: true })}
    >
      Finish desk
    </Button>
  </div>
</dialog>
