<script lang="ts">
  import { trickArt } from './trick-art'

  let { art, name }: { art: ReturnType<typeof trickArt>; name: string } = $props()
</script>

<svg
  class="trick-icon"
  data-symbol={art.symbol}
  aria-hidden="true"
  viewBox="0 0 32 32"
  fill="none"
  stroke="currentColor"
  stroke-width="2.2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  {#if art.symbol === 'tasks'}
    <rect x="5" y="6" width="21" height="23" rx="5" fill="var(--wash)" />
    <path d="M11 6V4h9v4h-9z" fill="currentColor" />
    <path d="m10 18 4 4L27 9" stroke-width="3.2" />
  {:else if art.symbol === 'notes'}
    <path d="M7 4h16a3 3 0 0 1 3 3v14l-7 7H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="var(--wash)" />
    <path d="M19 28v-5a2 2 0 0 1 2-2h5Z" fill="currentColor" />
    <path d="M11 2v5m9-5v5m-9 6h10m-10 5h5" />
  {:else if art.symbol === 'paint'}
    <path d="M12 19C3 17 6 25 2 28c8 2 15-1 13-7Z" fill="currentColor" />
    <path d="M10 17 25 3a3 3 0 0 1 4 4L16 22Zm5-4 5 5" fill="var(--wash)" />
    <path d="M7 3Q7 9 2 9q5 0 5 5 0-5 5-5Q7 9 7 3Z" fill="currentColor" stroke-width="1.5" />
  {:else if art.symbol === 'clock'}
    <circle cx="16" cy="17" r="11.5" fill="var(--wash)" />
    <path d="M16 10v7l5 3M3 7l5-4m16 0 5 4" stroke-width="2.8" />
    <circle cx="16" cy="17" r="1.4" fill="currentColor" />
  {:else if art.symbol === 'shapes'}
    <path d="M3 14 9 3l6 11Z" fill="var(--wash)" />
    <circle cx="23" cy="9" r="5.5" fill="currentColor" />
    <rect x="4" y="18" width="10" height="10" rx="2" />
    <path d="m23 17 6 6-6 6-6-6Z" fill="var(--wash)" />
  {:else if art.symbol === 'tools'}
    <path
      d="M16 11a8 8 0 0 1 10-8l-5 5 3 3 5-5a8 8 0 0 1-10 10L8 28a3 3 0 0 1-4-4L16 13Z"
      fill="var(--wash)"
    />
    <path d="m16 13 3 3-7 8-4-4Z" fill="currentColor" />
  {:else if art.symbol === 'calendar'}
    <rect x="3.5" y="6" width="25" height="22" rx="5" fill="var(--wash)" />
    <path d="M4 13h24M10 3v6m12-6v6" />
    <path d="M10 19h.1m5.9 0h.1M10 23h.1" stroke-width="3" />
    <path d="m19 22 2 2 4-5" />
  {:else if art.symbol === 'mail'}
    <rect x="3" y="6" width="26" height="20" rx="5" fill="var(--wash)" />
    <path d="m4 9 10 8q2 1.5 4 0l10-8M5 24l7-8m8 0 7 8" />
    <circle cx="16" cy="17" r="2.5" fill="currentColor" />
  {:else if art.symbol === 'bookmark'}
    <path d="M7 29V7q0-4 4-4h10q4 0 4 4v22l-9-6Z" fill="var(--wash)" />
    <path
      d="m16 8 1.5 3 3.5.5-2.5 2.5.5 3.5-3-1.5-3 1.5.5-3.5-2.5-2.5 3.5-.5Z"
      fill="currentColor"
      stroke-width="1.3"
    />
  {:else if art.symbol === 'files'}
    <path d="M3 24V8q0-3 3-3h6l4 4h8q3 0 3 3v3H7Z" fill="currentColor" />
    <path d="M3 24 6 14h24l-3 10q-.5 3-4 3H6q-3 0-3-3Z" fill="var(--wash)" />
    <path d="M11 19h7" />
  {:else if art.symbol === 'contacts'}
    <rect x="6" y="3.5" width="21" height="25" rx="4" fill="var(--wash)" />
    <path d="M3 10h5m-5 6h5m-5 6h5" />
    <circle cx="17.5" cy="12" r="3" fill="currentColor" />
    <path d="M12 22q1-4 5.5-4t5.5 4Z" fill="currentColor" />
  {:else if art.symbol === 'settings'}
    <path d="M4 8h24M4 16h24M4 24h24" />
    {#each [10, 22, 14] as cx, i (cx)}
      <circle {cx} cy={8 + i * 8} r="3.5" fill="var(--wash)" />
    {/each}
  {:else if art.symbol === 'connector'}
    <path d="m11 14 8-8q5-5 9 0 3 4-1 8l-5 5m-1-1-8 8q-5 5-9 0-3-4 1-8l5-5" />
    <path d="m11 21 10-10" stroke-width="3.5" />
    <path d="M7 3v5M4.5 5.5h5M25 24v5m-2.5-2.5h5" />
  {:else if art.symbol === 'desktop'}
    <rect x="3" y="5" width="26" height="18" rx="4" fill="var(--wash)" />
    <path d="M16 23v5m-6 0h12M3 11h26M10 11v12" />
  {:else if art.symbol === 'chat'}
    <path d="M3 11q0-6 6-6h14q6 0 6 6v7q0 6-6 6h-9l-7 5v-5q-4-1-4-6Z" fill="var(--wash)" />
    <path d="M10 14h.1m5.9 0h.1m5.9 0h.1" stroke-width="3.5" />
  {:else if art.symbol === 'code'}
    <rect x="3" y="5" width="26" height="22" rx="4" fill="var(--wash)" />
    <path d="m11 12-4 4 4 4m10-8 4 4-4 4m-4-10-2 12" />
  {:else if art.symbol === 'dashboard'}
    <rect x="3" y="4" width="26" height="24" rx="5" fill="var(--wash)" />
    <path d="M10 21v-4m6 4V10m6 11v-7" stroke-width="3" />
  {:else if art.symbol === 'key'}
    <path d="M13 15a8.5 8.5 0 1 1 5 5l-3 3h-4v4l-2 2H3v-6Z" fill="var(--wash)" />
    <circle cx="22" cy="10" r="2.5" fill="currentColor" stroke="none" />
  {:else if art.symbol === 'music'}
    <path d="M11 23V7l16-4v17M11 12l16-4" />
    <ellipse cx="7" cy="24" rx="4" ry="3.5" fill="currentColor" />
    <ellipse cx="23" cy="21" rx="4" ry="3.5" fill="currentColor" />
  {:else if art.symbol === 'weather'}
    <circle cx="12" cy="13" r="6" fill="var(--wash)" />
    <path d="M12 2v2M2 13h2m0-8 2 2m14-2-2 2" />
    <path d="M10 27a5 5 0 1 1 1-10 7 7 0 0 1 14 1 4.5 4.5 0 0 1 0 9Z" fill="var(--wash)" />
  {:else}
    <rect x="4" y="4" width="24" height="24" rx="8" fill="var(--wash)" />
    <text
      x="16"
      y="22"
      text-anchor="middle"
      font-weight="bold"
      font-size="17"
      fill="currentColor"
      stroke="none"
    >
      {Array.from(name.trim())[0]}
    </text>
  {/if}
</svg>
