<script>
  import { onMount } from "svelte";
  import Admin from "./parts/Admin.svelte";
  import Visitor from "./parts/Visitor.svelte";

  const { terminal, buffer } = $props();

  let home = $state.raw(null);
  let fault = $state(null);
  let local = $state({ ...buffer.data });
  let pending = null;

  const call = (route, input) => buffer.mode.connection.call(`/${route}`, input);

  const failed = (error) => (fault = error.message);

  const persist = () => {
    pending = null;
    terminal.client.runtime.entities.buffer
      .updateOne({ id: buffer.id }, { data: buffer.data })
      .catch(failed);
  };

  const hold = (patch) => {
    buffer.data = { ...buffer.data, ...patch };
    local = { ...buffer.data };
    clearTimeout(pending);
  };

  const retain = (patch) => {
    if (Object.keys(patch).length === 0) return;
    hold(patch);
    persist();
  };

  const defer = (patch) => {
    hold(patch);
    pending = setTimeout(persist, 400);
  };

  const reread = () => call("home", {}).then((seen) => ((home = seen), (fault = null)), failed);

  const act = (route, input, patch) =>
    call(route, input).then(() => (retain(patch), reread()), failed);

  const open = async (target) => {
    const reference = `${buffer.mode.daemon.reference.absolute}/mode/${target.type}/${target.slug}`;
    await terminal.repl.dispatch(`/mode ${reference}`);
    const mode = terminal.client.runtime.entities.mode.$entities
      .get()
      .find((listed) => listed.reference.absolute === reference);
    const made = await terminal.client.runtime.entities.buffer.create({
      thread: terminal.thread.id,
      mode: mode.id,
      data: target.data,
    });
    await terminal.setBuffer(made);
  };

  const opened = (target) => open(target).catch(failed);

  onMount(() => {
    reread();
  });
</script>

<div class="workshop">
  {#if fault}
    <p class="fault" role="alert">{fault}</p>
  {/if}
  {#if home === null}
    <p class="waiting">…</p>
  {:else if home.role === "admin"}
    <Admin {home} {local} {retain} {defer} {act} open={opened} />
  {:else}
    <Visitor {home} {local} {retain} {act} open={opened} />
  {/if}
</div>

<style>
  .workshop {
    box-sizing: border-box;
    height: 100%;
    overflow: auto;
    padding: var(--size-space-lg);
    background: var(--plane);
    color: var(--text-ink);
    font-family: var(--font-family-sans-text);
  }
  .fault {
    margin: 0 0 var(--size-space-sm);
    padding: var(--size-space-xs) var(--size-space-sm);
    border-radius: var(--shape-radius-sm);
    background: var(--signal-negative-tint);
    color: var(--signal-negative-ink);
    font-size: var(--size-type-sm);
  }
  .waiting {
    color: var(--text-muted);
  }
</style>
