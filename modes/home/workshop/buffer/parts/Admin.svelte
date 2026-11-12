<script>
  import { datetime, day, plainOf, zoneOf } from "../time.js";

  const { home, local, retain, defer, act, open } = $props();

  const fields = [
    ["name", "text", true],
    ["description", "text", false],
    ["start", "datetime-local", true],
    ["end", "datetime-local", true],
    ["zone", "text", true],
    ["venue", "text", true],
    ["address", "text", false],
    ["city", "text", true],
  ];

  const fresh = () => ({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone });

  const edited = (event) => ({
    slug: event.slug,
    name: event.name,
    ...(event.description === undefined ? {} : { description: event.description }),
    start: plainOf(event.start),
    end: plainOf(event.end),
    zone: zoneOf(event.start),
    venue: event.venue,
    ...(event.address === undefined ? {} : { address: event.address }),
    city: event.city,
    ...(event.guide === undefined ? {} : { guide: event.guide.slug }),
  });

  const typed = (field, value) => defer({ draft: { ...local.draft, [field]: value } });

  const sent = (draft) => ({
    ...Object.fromEntries(Object.entries(draft).filter(([, value]) => value !== "")),
    start: datetime(draft.start),
    end: datetime(draft.end),
  });

  const submitted = (event) => {
    event.preventDefault();
    act("event", sent(local.draft), { draft: undefined });
  };

  const appointed = (event) => {
    event.preventDefault();
    act("admin", { user: local.nominee }, { nominee: undefined });
  };
</script>

<div class="admin">
  {#if home.modes.length}
    <nav class="modes">
      {#each home.modes as mode (`${mode.type}/${mode.slug}`)}
        <button onclick={() => open(mode)}>{mode.name}</button>
      {/each}
    </nav>
  {/if}

  <section class="events">
    <header>
      <h2>Events</h2>
      <button onclick={() => retain({ draft: fresh() })}>new event</button>
    </header>
    <table>
      <tbody>
        {#each home.events as event (event.slug)}
          <tr data-when={event.when}>
            <td class="date">{day(event.start)}</td>
            <td>{event.name}</td>
            <td>{event.city}</td>
            <td class="muted">{event.guide ? event.guide.name : "no guide"}</td>
            <td class="count">{event.attendees} attending</td>
            <td class="edit"
              ><button onclick={() => retain({ draft: edited(event) })}>edit</button></td>
          </tr>
        {:else}
          <tr><td class="muted">No events yet.</td></tr>
        {/each}
      </tbody>
    </table>
  </section>

  {#if local.draft}
    <form onsubmit={submitted}>
      <h2>{local.draft.slug ?? "New event"}</h2>
      {#each fields as [field, kind, required] (field)}
        <label>
          <span>{field}</span>
          <input
            type={kind}
            {required}
            value={local.draft[field] ?? ""}
            oninput={(event) => typed(field, event.currentTarget.value)} />
        </label>
      {/each}
      <label>
        <span>guide</span>
        <select
          value={local.draft.guide ?? ""}
          onchange={(event) => typed("guide", event.currentTarget.value)}>
          <option value="">no guide</option>
          {#each home.guides as guide (guide.slug)}
            <option value={guide.slug}>{guide.name}</option>
          {/each}
        </select>
      </label>
      <div class="actions">
        <button type="submit" class="primary">save</button>
        <button type="button" onclick={() => retain({ draft: undefined })}>cancel</button>
      </div>
    </form>
  {/if}

  <form class="admins" onsubmit={appointed}>
    <span>admins</span>
    <span class="names">{home.admins.join(" · ")}</span>
    <input
      placeholder="username"
      required
      value={local.nominee ?? ""}
      oninput={(event) => defer({ nominee: event.currentTarget.value })} />
    <button type="submit">make admin</button>
  </form>
</div>

<style>
  .admin {
    display: grid;
    gap: var(--size-space-lg);
    color: var(--text-ink);
  }
  .modes {
    display: flex;
    flex-wrap: wrap;
    gap: var(--size-space-sm);
  }
  .modes button {
    padding: var(--size-space-sm) var(--size-space-md);
    border-radius: var(--shape-radius-card);
    background: var(--plane-lift);
    font-size: var(--size-type-md);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--size-space-xs);
  }
  h2 {
    margin: 0;
    font-size: var(--size-type-md);
    color: var(--text-strong);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--size-type-sm);
  }
  td {
    padding: var(--size-space-xs) var(--size-space-sm) var(--size-space-xs) 0;
    border-bottom: 1px solid var(--divider);
  }
  tr[data-when="past"] {
    color: var(--text-muted);
  }
  .date,
  .count {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .muted {
    color: var(--text-muted);
  }
  .edit {
    text-align: right;
  }
  form {
    display: grid;
    gap: var(--size-space-xs);
    max-width: 32rem;
    padding: var(--size-space-md);
    border: 1px solid var(--boundary-soft);
    border-radius: var(--shape-radius-card);
    background: var(--plane-lift);
  }
  label {
    display: grid;
    grid-template-columns: 7rem 1fr;
    align-items: center;
    gap: var(--size-space-sm);
    font-size: var(--size-type-sm);
  }
  label span {
    color: var(--text-muted);
  }
  input,
  select {
    font: inherit;
    padding: var(--size-space-2xs) var(--size-space-xs);
    border: 1px solid var(--boundary);
    border-radius: var(--shape-radius-field);
    background: var(--control-field);
    color: var(--text-ink);
  }
  .admins {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--size-space-sm);
    max-width: none;
    padding: 0;
    border: 0;
    background: none;
    font-size: var(--size-type-sm);
  }
  .admins span:first-child {
    color: var(--text-muted);
  }
  .actions {
    display: flex;
    gap: var(--size-space-xs);
    margin-top: var(--size-space-xs);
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
</style>
