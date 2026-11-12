<script>
  import { hours } from "../time.js";

  const { event, large = false, open, onattend } = $props();
</script>

<article class="card" class:large data-when={event.when}>
  {#if large}<p class="today">today</p>{/if}
  <h3>{event.name}</h3>
  {#if event.description}<p class="description">{event.description}</p>{/if}
  <p class="line">{hours(event)}</p>
  <p class="line">
    {event.venue}{#if event.address}, {event.address}{/if} · {event.city}
  </p>
  {#if event.guide}<p class="line guide">{event.guide.name}</p>{/if}
  <div class="actions">
    {#each event.opens as target (`${target.type}/${target.slug}`)}
      <button class="primary" onclick={() => open(target)}
        >{large ? "start the build" : "open the guide"}</button>
    {/each}
    {#if event.attending}
      <span class="attending">attending</span>
    {:else if event.when !== "past"}
      <button onclick={() => onattend(event)}>attend</button>
    {/if}
  </div>
</article>

<style>
  .card {
    display: grid;
    gap: var(--size-space-2xs);
    padding: var(--size-space-sm) var(--size-space-md);
    border: 1px solid var(--boundary-soft);
    border-radius: var(--shape-radius-card);
    background: var(--plane-lift);
    color: var(--text-ink);
  }
  .card[data-when="past"] {
    color: var(--text-muted);
  }
  .large {
    gap: var(--size-space-xs);
    padding: var(--size-space-lg);
    border-color: var(--signal-primary);
  }
  .today {
    margin: 0;
    font-size: var(--size-type-xs);
    text-transform: var(--shape-label-case);
    letter-spacing: var(--shape-label-track);
    color: var(--signal-primary-ink);
  }
  h3 {
    margin: 0;
    font-size: var(--size-type-md);
    color: var(--text-strong);
  }
  .large h3 {
    font-size: var(--size-type-2xl);
  }
  .description,
  .line {
    margin: 0;
    font-size: var(--size-type-sm);
  }
  .description,
  .guide {
    color: var(--text-muted);
  }
  .large .line {
    font-size: var(--size-type-md);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--size-space-xs);
    margin-top: var(--size-space-2xs);
  }
  button {
    font: inherit;
    font-size: var(--size-type-sm);
    padding: var(--size-space-2xs) var(--size-space-sm);
    border: 1px solid var(--boundary);
    border-radius: var(--shape-radius-key);
    background: var(--control-field);
    color: var(--text-ink);
    cursor: pointer;
  }
  .primary {
    border-color: var(--signal-primary);
    background: var(--signal-primary);
    color: var(--signal-primary-on);
  }
  .attending {
    font-size: var(--size-type-xs);
    padding: var(--size-space-2xs) var(--size-space-xs);
    border-radius: var(--shape-radius-pill);
    background: var(--signal-positive-tint);
    color: var(--signal-positive-ink);
  }
</style>
