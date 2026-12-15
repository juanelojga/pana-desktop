<script lang="ts">
  import Icon from './Icon.svelte'
  import Problem from './Problem.svelte'
  import { onMount, type Snippet } from 'svelte'
  import type { Session } from '../state/session.svelte'

  let {
    m,
    title,
    children,
    form = false,
    onDismiss,
    wide = false,
  }: {
    m: Session
    title: string
    children: Snippet
    form?: boolean
    onDismiss?: () => void
    wide?: boolean
  } = $props()
  let ref = $state<HTMLDialogElement>()
  const mobile = PanaSheet.compact.matches
  const api = mobile ? PanaSheet : PanaDialog
  onMount(() => {
    const el = ref!
    const opener = m.opener
    const changed = (e: Event) => {
      if (e.target === el && e instanceof CustomEvent && !e.detail.open)
        (onDismiss || (() => m.show(null)))()
    }
    el.addEventListener('pana-open-change', changed)
    api.open(el, opener)
    return () => {
      const ctx = el.querySelector('.pana-context-menu')
      if (ctx) {
        PanaContextMenu.close()
        document.body.appendChild(ctx)
      }
      el.removeEventListener('pana-open-change', changed)
      if (el.open) api.close(el)
      requestAnimationFrame(() => {
        if (document.querySelector<HTMLElement>('dialog[open]')) return
        const target =
          opener?.isConnected && opener.getClientRects().length && !opener.matches(':disabled')
            ? opener
            : (opener?.hasAttribute('data-overflow-indicator') &&
                document.querySelector<HTMLElement>('[data-overflow-indicator]:not([hidden])')) ||
              document.querySelector<HTMLElement>('[aria-label="Manage favorites"]') ||
              document.querySelector<HTMLElement>('main h1')
        target?.focus({ preventScroll: true })
      })
    }
  })
  const attributes = $derived({ 'aria-label': title, 'data-purpose': form ? 'form' : undefined })
</script>

{#snippet close()}
  <button
    type="button"
    class="pana-button pana-button--ghost pana-icon-button"
    aria-label="Close"
    onclick={() => api.close(ref!)}
  >
    <Icon name="cancel-01" />
  </button>
{/snippet}
{#snippet content()}
  <div class="panel-content">
    <Problem {m} />
    {@render children?.()}
  </div>
{/snippet}
{#if mobile}
  <dialog class="pana-bottom-sheet" data-height="hug" bind:this={ref} {...attributes}>
    <div class="pana-bottom-sheet__panel">
      <div class="pana-bottom-sheet__handle" aria-hidden="true"></div>
      <div class="pana-bottom-sheet__header">
        <h2 class="pana-bottom-sheet__title">{title}</h2>
        {@render close()}
      </div>
      <div class="pana-bottom-sheet__body">
        {@render content()}
      </div>
    </div>
  </dialog>
{:else}
  <dialog class={'pana-dialog' + (wide ? ' wide' : '')} bind:this={ref} {...attributes}>
    <div class="pana-dialog__header">
      <div class="pana-dialog__titles">
        <h2 class="pana-dialog__title">{title}</h2>
      </div>
      <div class="pana-dialog__actions">
        {@render close()}
      </div>
    </div>
    <div class="pana-dialog__content">
      {@render content()}
    </div>
  </dialog>
{/if}
