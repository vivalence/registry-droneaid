import { specimen } from "@vivalence/typology";
import { traits as catalog, UserEntity } from "@vivalence/runtime";
import { DAEMON, mode, mount } from "../../../tests/rig.js";
import * as event from "../event.viva.js";
import symbols from "../dataset/symbols/ontological.js";

const { DATASET } = catalog.mode;
const { describe, it, expect, beforeAll, afterAll } = specimen;

const HERE = new URL("../", import.meta.url).pathname;

const DRESDEN = {
  slug: "dresden",
  name: "DroneAid workshop Dresden",
  start: "2026-12-05T10:00:00+01:00[Europe/Berlin]",
  end: "2026-12-05T17:00:00+01:00[Europe/Berlin]",
  venue: "Zentralwerk",
  address: "Riesaer Str. 32, 01127 Dresden",
  city: "Dresden",
  guide: "quadrocopter",
};

const slugs = (entities) => entities.map((entity) => entity.slug);

describe("@droneaid/topology/event — the manifest and its vocabulary", () => {
  it("P-manifest: a DATASET topology named event; two literal traits, one note trait", () => {
    expect(event.manifest.type).toBe("topology");
    expect(event.manifest.slug).toBe("event");
    expect(event.manifest.traits).toEqual(["DATASET"]);
    expect(Object.keys(event.traits).sort()).toEqual(["literal", "note"]);
    expect(event.traits.literal.map((one) => one.name)).toEqual(["SCHEDULED", "SITED"]);
    expect(event.traits.note.map((one) => one.name)).toEqual(["ATTENDING"]);
  });

  it("P-root: one symbol, event, the kind's TOPOGRAPHICAL root", () => {
    expect(symbols.map((symbol) => [symbol.slug, symbol.traits])).toEqual([
      ["event", ["ONTOLOGICAL", "LABELED", "TOPOGRAPHICAL"]],
    ]);
  });
});

describe("events and a user's part in them, in a daemon", { sanitizeResources: false, sanitizeOps: false }, () => {
  let rig;
  let topology;

  beforeAll(async () => {
    rig = await mount({ modes: [event] });
    topology = await rig.seat(mode({ ...event, source: { dirname: HERE } }, HERE));
    await DATASET(topology, rig.daemon);
    const root = await rig.entities.symbol.findOneOrFail({ slug: "guide" });
    const guide = rig.literal.create({
      slug: "quadrocopter",
      daemon: DAEMON,
      mode: root.mode,
      traits: ["LABELED"],
      trait: { LABELED: { name: "Quadrocopter" } },
    });
    guide.symbols.add(root);
    await rig.em.flush();
  });

  afterAll(() => rig.close());

  it("P-mint: an event wears LABELED SCHEDULED SITED, uses its guide, and belongs to the topology", async () => {
    const minted = await rig.literal.event(DRESDEN);
    rig.em.clear();
    const held = await rig.literal.findOneOrFail({ slug: "dresden" }, { populate: ["uses"] });
    expect(held.ontology).toBe("event");
    expect(held.traits).toEqual(["LABELED", "SCHEDULED", "SITED"]);
    expect(held.trait).toEqual({
      LABELED: { name: "DroneAid workshop Dresden" },
      SCHEDULED: { start: DRESDEN.start, end: DRESDEN.end },
      SITED: { venue: "Zentralwerk", city: "Dresden", address: "Riesaer Str. 32, 01127 Dresden" },
    });
    expect(slugs(held.uses.getItems())).toEqual(["quadrocopter"]);
    expect([held.mode.id, held.daemon.slug]).toEqual([topology.id, DAEMON]);
    expect(minted.id).toBe(held.id);
  });

  it("P-next: no slug mints the next free event.N", async () => {
    const { slug, ...unnamed } = DRESDEN;
    expect(slugs([await rig.literal.event(unnamed), await rig.literal.event(unnamed)])).toEqual([
      "event.1",
      "event.2",
    ]);
  });

  it("P-over: the event's own traits are set whole, another's stay; no guide drops only the guide's use", async () => {
    const held = await rig.literal.findOneOrFail({ slug: "dresden" });
    held.traits = [...held.traits, "TEAMED"];
    held.trait = { ...held.trait, TEAMED: { size: 4 } };
    await rig.em.flush();
    const { guide, address, ...bare } = DRESDEN;
    await rig.literal.event({ ...bare, description: "Build a PT10 in a day" });
    rig.em.clear();
    const over = await rig.literal.findOneOrFail({ slug: "dresden" }, { populate: ["uses"] });
    expect(over.traits).toEqual(["TEAMED", "LABELED", "SCHEDULED", "SITED"]);
    expect(over.trait.TEAMED).toEqual({ size: 4 });
    expect(over.trait.LABELED).toEqual({ name: "DroneAid workshop Dresden", description: "Build a PT10 in a day" });
    expect(over.trait.SITED).toEqual({ venue: "Zentralwerk", city: "Dresden" });
    expect(over.uses.getItems()).toEqual([]);
    await rig.literal.event(DRESDEN);
  });

  it("P-refused: an end before the start, a guide that is no guide, a slug of another kind, a time with no zone, an empty field", async () => {
    await expect(rig.literal.event({ ...DRESDEN, end: DRESDEN.start })).rejects.toThrow("before it opens");
    await expect(rig.literal.event({ ...DRESDEN, guide: "nowhere" })).rejects.toThrow('no guide "nowhere"');
    await expect(rig.literal.event({ ...DRESDEN, guide: "dresden" })).rejects.toThrow("is a event, not a guide");
    await expect(rig.literal.event({ ...DRESDEN, slug: "quadrocopter" })).rejects.toThrow("is a guide, not an event");
    await expect(rig.literal.event({ ...DRESDEN, start: "2026-12-05T10:00:00" })).rejects.toThrow("not an event: /start");
    await expect(rig.literal.event({ ...DRESDEN, address: "" })).rejects.toThrow("not an event: /address");
  });

  it("P-calendar: events by the instant they open, whatever their zone", async () => {
    await rig.literal.event({ ...DRESDEN, slug: "sofia", city: "Sofia", start: "2026-12-05T10:30:00+02:00[Europe/Sofia]", end: "2026-12-05T18:00:00+02:00[Europe/Sofia]" });
    await rig.literal.event({ ...DRESDEN, slug: "hamburg", city: "Hamburg", start: "2026-12-04T10:00:00+01:00[Europe/Berlin]", end: "2026-12-04T16:00:00+01:00[Europe/Berlin]" });
    expect(slugs(await rig.literal.calendar())).toEqual(["hamburg", "sofia", "dresden", "event.1", "event.2"]);
  });

  it("P-attend: one note per user and event, on the event, of no mode; attendance reads every one", async () => {
    const dresden = await rig.literal.findOneOrFail({ slug: "dresden" });
    const ada = rig.em.create(UserEntity, { slug: "ada" });
    await rig.em.flush();
    const first = await rig.entities.note.attend(ada, dresden);
    expect((await rig.entities.note.attend(ada, dresden)).id).toBe(first.id);
    await rig.entities.note.attend(rig.user, dresden);
    rig.em.clear();
    const held = await rig.entities.note.findOneOrFail({ id: first.id }, { filters: { user: false } });
    expect([held.slug, held.mode, held.literal.id, held.user.id]).toEqual(["attending.dresden", null, dresden.id, ada.id]);
    const attendance = await rig.entities.note.attendance();
    expect(attendance.filter((note) => note.literal.id === dresden.id).length).toBe(2);
    const quadrocopter = await rig.literal.findOneOrFail({ slug: "quadrocopter" });
    await expect(rig.entities.note.attend(ada, quadrocopter)).rejects.toThrow("is a guide, not an event");
  });
});
