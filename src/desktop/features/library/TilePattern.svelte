<script lang="ts">
  let { pattern }: { pattern: string } = $props()
</script>

<span class="tile-pattern" aria-hidden="true">
  <svg viewBox="-90 -90 180 180" fill="currentColor">
    {#if pattern === 'rings'}
      {#each Array(8) as _, i}
        <circle fill="none" stroke="currentColor" stroke-width="6" r={10 + i * 11} />
      {/each}
    {:else if pattern === 'sun'}
      {#each Array(14) as _, i}
        <g transform={'rotate(' + (360 * i) / 14 + ')'}>
          <rect width="16" height="68" y="12" x="-8" rx="8" />
        </g>
      {/each}
    {:else if pattern === 'flower'}
      {#each Array(9) as _, i}
        <g transform={'rotate(' + (360 * i) / 9 + ')'}>
          <ellipse cy="-42" rx="17" ry="42" />
        </g>
      {/each}
    {:else if pattern === 'waves'}
      <g transform="rotate(-33)" stroke="currentColor" stroke-width="8" fill="none">
        {#each Array(11) as _, i}
          <path
            transform={'translate(0 ' + (i * 16 - 80) + ')'}
            d="M-110 0q25-28 50 0t50 0t50 0t50 0"
          />
        {/each}
      </g>
    {:else if pattern === 'blocks'}
      <g transform="rotate(-20)">
        <rect x="-82" y="-82" width="81" height="81" rx="4" />
        <rect width="81" height="81" rx="4" />
        <circle cx="-41" cy="41" r="40" />
        <circle cx="41" cy="-41" r="40" />
      </g>
    {:else if pattern === 'gear'}
      {#each Array(12) as _, i}
        <g transform={'rotate(' + (360 * i) / 12 + ')'}>
          <rect width="23" height="54" x="-11.5" y="32" rx="3" />
        </g>
      {/each}
    {:else if pattern === 'dots'}
      <g transform="rotate(-20)">
        {#each Array(36) as _, i}
          <circle cx={-67 + (i % 6) * 27} cy={-67 + Math.floor(i / 6) * 27} r="11" />
        {/each}
      </g>
    {:else if pattern === 'orbit'}
      <g transform="rotate(25)" stroke="currentColor" stroke-width="6" fill="none">
        {#each Array(5) as _, i}
          <ellipse cy={i * 18 - 36} rx="75" ry="40" />
        {/each}
      </g>
    {:else if pattern === 'chevrons'}
      <g transform="rotate(18)" stroke="currentColor" stroke-width="19" fill="none">
        {#each Array(5) as _, i}
          <path d="M-72 -66 0 2 72 -66" transform={'translate(0 ' + i * 31 + ')'} />
        {/each}
      </g>
    {:else if pattern === 'sheets'}
      <g transform="rotate(4)" stroke="currentColor" stroke-width="6" fill="none">
        {#each Array(5) as _, i}
          <rect x={i * 16 - 98} y={-42 - i * 12} width="140" height="150" rx="20" />
        {/each}
      </g>
    {:else if pattern === 'clover'}
      {#each Array(6) as _, i}
        <g transform={'rotate(' + (360 * i) / 6 + ')'}>
          <circle r="29" cy="51" />
        </g>
      {/each}
    {:else if pattern === 'rays'}
      {#each Array(20) as _, i}
        <g transform={'rotate(' + (360 * i) / 20 + ')'}>
          <path d="M-7 25-12 82H12L7 25Z" />
        </g>
      {/each}
    {/if}
  </svg>
</span>
