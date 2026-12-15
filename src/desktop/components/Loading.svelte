<script lang="ts">
</script>

<div class="loading" aria-busy="true" aria-label="Loading desktop">
  {#each [1, 2, 3] as i}
    <div
      class="pana-skeleton"
      aria-hidden="true"
      style:--pana-skeleton-height="64px"
      style:--pana-skeleton-index={i}
    ></div>
  {/each}
</div>
