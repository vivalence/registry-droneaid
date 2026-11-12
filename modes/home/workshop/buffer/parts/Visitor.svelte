<script>
  import Card from "./Card.svelte";
  import Month from "./Month.svelte";
  import { dayOf, localDay, monthOf } from "../time.js";

  const { home, local, retain, act, open } = $props();

  const today = $derived(home.events.filter((event) => event.when === "today"));
  const coming = $derived(home.events.filter((event) => event.when === "coming"));
  const month = $derived(
    local.month ?? monthOf(coming.length ? dayOf(coming[0].start) : localDay(new Date())),
  );

  const attend = (event) => act("attend", { event: event.slug }, {});
</script>

<div class="visitor">
  {#if home.claimable}
    <p class="claim">
      This workshop has no admin yet.
      <button onclick={() => act("claim", {}, {})}>claim it</button>
    </p>
  {/if}
  {#each today as event (event.slug)}
    <Card {event} large {open} onattend={attend} />
  {/each}
  <div class="split">
    <Month {month} events={home.events} onmonth={(next) => retain({ month: next })} />
    <ol class="events">
      {#each coming as event (event.slug)}
        <li><Card {event} {open} onattend={attend} /></li>
      {:else}
        <li class="none">No workshops planned.</li>
      {/each}
    </ol>
  </div>
</div>

<style>
  .visitor {
    display: grid;
    gap: var(--size-space-lg);
  }
  .claim {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--size-space-sm);
    font-size: var(--size-type-sm);
    color: var(--text-muted);
  }
  .claim button {
    font: inherit;
    padding: var(--size-space-2xs) var(--size-space-sm);
    border: 1px solid var(--boundary);
    border-radius: var(--shape-radius-key);
    background: var(--control-field);
    color: var(--text-ink);
    cursor: pointer;
  }
  .split {
    display: grid;
    grid-template-columns: minmax(16rem, 20rem) 1fr;
    gap: var(--size-space-lg);
    align-items: start;
  }
  .events {
    display: grid;
    gap: var(--size-space-sm);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .none {
    font-size: var(--size-type-sm);
    color: var(--text-muted);
  }
  @media (max-width: 40rem) {
    .split {
      grid-template-columns: 1fr;
    }
  }
</style>
