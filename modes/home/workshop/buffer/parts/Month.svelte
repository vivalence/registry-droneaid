<script>
  import { localDay, shifted, spans, titled, weeks } from "../time.js";

  const { month, events, onmonth } = $props();

  const today = localDay(new Date());
</script>

<section class="month">
  <header>
    <button aria-label="previous month" onclick={() => onmonth(shifted(month, -1))}>‹</button>
    <h2>{titled(month)}</h2>
    <button aria-label="next month" onclick={() => onmonth(shifted(month, 1))}>›</button>
  </header>
  <div class="grid" role="grid">
    {#each ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as weekday (weekday)}
      <span class="weekday">{weekday}</span>
    {/each}
    {#each weeks(month) as week, row (row)}
      {#each week as date, column (column)}
        {#if date === null}
          <span class="day empty"></span>
        {:else}
          {@const marked = events.filter((event) => spans(event, date))}
          <span
            class="day"
            class:today={date === today}
            class:event={marked.length > 0}
            class:attending={marked.some((event) => event.attending)}
            title={marked.map((event) => event.name).join(" · ")}>
            {Number(date.slice(8))}
          </span>
        {/if}
      {/each}
    {/each}
  </div>
</section>

<style>
  .month {
    display: grid;
    gap: var(--size-space-xs);
    color: var(--text-ink);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h2 {
    margin: 0;
    font-size: var(--size-type-md);
    color: var(--text-strong);
  }
  header button {
    font: inherit;
    width: var(--size-key);
    height: var(--size-key);
    border: 1px solid var(--boundary-soft);
    border-radius: var(--shape-radius-key);
    background: var(--control-field);
    color: var(--text-ink);
    cursor: pointer;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: var(--size-space-2xs);
    text-align: center;
  }
  .weekday {
    font-size: var(--size-type-2xs);
    color: var(--text-muted);
  }
  .day {
    padding: var(--size-space-2xs) 0;
    border-radius: var(--shape-radius-xs);
    font-size: var(--size-type-sm);
    font-variant-numeric: tabular-nums;
  }
  .today {
    outline: 1px solid var(--boundary-strong);
  }
  .event {
    background: var(--signal-primary-tint);
    color: var(--signal-primary-ink);
  }
  .attending {
    background: var(--signal-primary);
    color: var(--signal-primary-on);
  }
</style>
