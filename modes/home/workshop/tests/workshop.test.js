import { contexts, shard, sleep, specimen, steer, Twitch, Vector } from "@vivalence/typology";
import { traits as catalog, UserEntity } from "@vivalence/runtime";
import { DAEMON, mode, mount } from "../../../../tests/rig.js";
import { renderView } from "../../../../tests/render.js";
import * as event from "../../../../topologies/event/event.viva.js";
import { EVENT } from "../../../../topologies/event/schematics.js";
import * as workshop from "../workshop.viva.js";
import { ahead, nearest, today, when } from "../calendar.js";
import { datetime, hours, shifted, weeks } from "../buffer/time.js";

const { DATASET } = catalog.mode;
const { describe, it, expect, beforeAll, afterAll } = specimen;

const TOPOLOGY = new URL("../../../../topologies/event/", import.meta.url).pathname;
const HERE = new URL("../", import.meta.url).pathname;
const PARTS = new URL("../buffer/parts/", import.meta.url).pathname;

const scheduled = (slug, start, end) => ({ slug, trait: { SCHEDULED: { start, end } } });

const BERLIN = (day, time) => `2026-12-${day}T${time}:00+01:00[Europe/Berlin]`;

const zonedFrom = (instant, zone) => instant.toZonedDateTimeISO(zone).round("second").toString();

describe("@droneaid/home/workshop — the calendar's rule, pure", () => {
  const now = Temporal.Instant.from("2026-12-05T08:00:00Z");

  it("P-today: an event is today when its own calendar day, in its own zone, holds now", () => {
    expect(today(scheduled("a", BERLIN("05", "10:00"), BERLIN("05", "17:00")), now)).toBe(true);
    expect(today(scheduled("b", BERLIN("04", "18:00"), BERLIN("06", "12:00")), now)).toBe(true);
    expect(today(scheduled("c", BERLIN("06", "10:00"), BERLIN("06", "17:00")), now)).toBe(false);
    const late = Temporal.Instant.from("2026-12-05T23:30:00Z");
    expect(today(scheduled("d", BERLIN("05", "10:00"), BERLIN("05", "17:00")), late)).toBe(false);
    const pacific = scheduled(
      "e",
      "2026-12-05T10:00:00-08:00[America/Los_Angeles]",
      "2026-12-05T17:00:00-08:00[America/Los_Angeles]",
    );
    expect(today(pacific, late)).toBe(true);
  });

  it("P-when: today before past before coming", () => {
    const evening = Temporal.Instant.from("2026-12-05T19:00:00Z");
    expect(when(scheduled("a", BERLIN("05", "10:00"), BERLIN("05", "17:00")), evening)).toBe("today");
    expect(when(scheduled("b", BERLIN("04", "10:00"), BERLIN("04", "17:00")), evening)).toBe("past");
    expect(when(scheduled("c", BERLIN("09", "10:00"), BERLIN("09", "17:00")), evening)).toBe("coming");
  });

  it("P-ahead: an event is ahead when it opens after now and within 72 hours of it", () => {
    expect(ahead(scheduled("a", BERLIN("08", "08:59"), BERLIN("08", "17:00")), now)).toBe(true);
    expect(ahead(scheduled("b", BERLIN("08", "09:01"), BERLIN("08", "17:00")), now)).toBe(false);
    expect(ahead(scheduled("c", BERLIN("05", "08:00"), BERLIN("05", "17:00")), now)).toBe(false);
  });

  it("P-nearest: today's event wins over a sooner one ahead; else the first ahead; else none", () => {
    const tonight = scheduled("tonight", BERLIN("05", "18:00"), BERLIN("05", "20:00"));
    const soon = scheduled("soon", BERLIN("06", "10:00"), BERLIN("06", "17:00"));
    const later = scheduled("later", BERLIN("07", "10:00"), BERLIN("07", "17:00"));
    const far = scheduled("far", BERLIN("20", "10:00"), BERLIN("20", "17:00"));
    expect(nearest([soon, tonight, later], now).slug).toBe("tonight");
    expect(nearest([soon, later, far], now).slug).toBe("soon");
    expect(nearest([far], now)).toBe(undefined);
    expect(nearest([], now)).toBe(undefined);
  });

  it("P-time: the clock reads the event's own zone; a month is whole weeks from Monday", () => {
    expect(hours({ start: BERLIN("05", "10:00"), end: BERLIN("05", "17:00") })).toMatch(/10:00.*(17:00|05:00)/);
    const pacific = {
      start: "2026-12-05T10:00:00-08:00[America/Los_Angeles]",
      end: "2026-12-05T11:00:00-08:00[America/Los_Angeles]",
    };
    expect(hours(pacific)).toMatch(/10:00.*11:00/);
    expect(weeks("2026-12").map((week) => week.length)).toEqual([7, 7, 7, 7, 7]);
    expect(weeks("2026-12")[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weeks("2026-02").flat().filter(Boolean).length).toBe(28);
    expect([shifted("2026-12", 1), shifted("2026-01", -1)]).toEqual(["2027-01", "2025-12"]);
    expect([datetime("2026-12-05T10:00"), datetime("2026-12-05T10:00:30")]).toEqual(["2026-12-05T10:00:00", "2026-12-05T10:00:30"]);
  });
});

describe("@droneaid/home/workshop — the manifest and the route's copy of the event", () => {
  it("P-manifest: SURFACED EXPOSED TWITCHY, each with its export; one surface; the ADMINISTERING note trait", () => {
    expect(workshop.manifest.type).toBe("home");
    expect(workshop.manifest.slug).toBe("workshop");
    expect(workshop.manifest.traits).toEqual(["SURFACED", "EXPOSED", "TWITCHY"]);
    expect(Object.keys(workshop).sort()).toEqual(["aperture", "buffer", "manifest", "surfaces", "traits", "twitch"]);
    expect(workshop.surfaces.map((surface) => [surface.slug, surface.mount])).toEqual([["workshop", "buffer/Home.svelte"]]);
    expect(workshop.traits.note.map((one) => one.name)).toEqual(["ADMINISTERING"]);
  });

  it("P-pinned: /event takes the event field by field as the topology does — its hours a wall clock and a zone", () => {
    const [signature] = workshop.aperture.edge("event");
    const route = signature.input;
    const kept = (schema) => ({ type: schema.type, minLength: schema.minLength, pattern: schema.pattern });
    const shared = Object.keys(EVENT.properties).filter((key) => key !== "start" && key !== "end");
    expect(Object.keys(route.properties).sort()).toEqual([...shared, "start", "end", "zone"].sort());
    for (const key of shared) expect(kept(route.properties[key]), key).toEqual(kept(EVENT.properties[key]));
    expect(route.required.toSorted()).toEqual([...EVENT.required, "zone"].toSorted());
  });
});

describe("@droneaid/home/workshop — over a daemon", { sanitizeResources: false, sanitizeOps: false }, () => {
  let rig;
  let home;
  let call;
  let ada;
  const heard = [];

  beforeAll(async () => {
    rig = await mount({ modes: [event, workshop] });
    const topology = await rig.seat(mode({ ...event, source: { dirname: TOPOLOGY } }, TOPOLOGY));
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
    const seated = await rig.seat(mode({ ...workshop, source: { dirname: HERE } }, HERE));
    home = { id: seated.id, entity: seated.entity, daemon: DAEMON, manifest: workshop.manifest };
    rig.daemon.modes = {
      guide: { player: { manifest: { name: "Guide" } }, editor: { manifest: { name: "Guide editor" } } },
    };
    const die = { ...rig.daemon, mode: home };
    const bound = new Vector().use(shard.context.spread(contexts.modeDie, die)).graft(workshop.aperture);
    call = (path, user, input = {}) => steer.dispatch.invoke(bound, path, steer.strategy.direct)({ user, input });
    const twitch = new Twitch().use(shard.context.spread(contexts.modeDie, die)).use(shard.datamap.owned());
    twitch.branch("/after").use(shard.datamap.detached(rig.daemon.datamap));
    twitch.graft(workshop.twitch);
    twitch.open("/after/note/create", (ctx) => heard.push(ctx.input.entity.slug));
    rig.daemon.datamap.registerSubscriber(twitch);
    ada = rig.em.create(UserEntity, { slug: "ada" });
    await rig.em.flush();
  });

  afterAll(() => rig.close());

  const FORM = {
    name: "DroneAid workshop Dresden",
    start: "2030-06-05T10:00:00",
    end: "2030-06-05T17:00:00",
    zone: "Europe/Berlin",
    venue: "Zentralwerk",
    city: "Dresden",
    guide: "quadrocopter",
  };

  it("P-unclaimed: no admin yet — every caller is a visitor, told the workshop is claimable; /event and /admin are refused", async () => {
    expect(await call("/home", rig.user)).toEqual({ role: "visitor", events: [], claimable: true });
    await expect(call("/event", rig.user, FORM)).rejects.toThrow("beef administers no workshop on this daemon");
    await expect(call("/admin", rig.user, { user: "beef" })).rejects.toThrow("administers no workshop");
  });

  it("P-claim: the first claim makes an admin; a second is refused; the admin sees admins, guides and the mounted modes", async () => {
    const note = await call("/claim", rig.user);
    expect([note.slug, note.mode, note.literal]).toEqual(["administering", undefined, undefined]);
    await expect(call("/claim", ada)).rejects.toThrow("already have an admin");
    const seen = await call("/home", rig.user);
    expect(seen.role).toBe("admin");
    expect(seen.admins).toEqual(["beef"]);
    expect(seen.guides).toEqual([{ slug: "quadrocopter", name: "Quadrocopter" }]);
    expect(seen.modes).toEqual([
      { type: "guide", slug: "editor", name: "Guide editor", data: {} },
      { type: "guide", slug: "player", name: "Guide", data: {} },
    ]);
    expect(await call("/home", ada)).toEqual({ role: "visitor", events: [], claimable: false });
  });

  it("P-event: the admin sets an event on a wall clock and a zone; no slug mints event.N; a slug sets it again", async () => {
    const first = await call("/event", rig.user, FORM);
    const second = await call("/event", rig.user, { ...FORM, start: "2030-06-05T18:00:00", end: "2030-06-05T20:00:00" });
    expect([first.slug, second.slug]).toEqual(["event.1", "event.2"]);
    expect(first.trait.SCHEDULED).toEqual({
      start: "2030-06-05T10:00:00+02:00[Europe/Berlin]",
      end: "2030-06-05T17:00:00+02:00[Europe/Berlin]",
    });
    const over = await call("/event", rig.user, { ...FORM, slug: "event.2", name: "Evening session" });
    expect([over.slug, over.trait.LABELED.name]).toEqual(["event.2", "Evening session"]);
    const seen = await call("/home", ada);
    expect(seen.events.map((card) => card.slug)).toEqual(["event.1", "event.2"]);
    expect(seen.events[0]).toEqual({
      slug: "event.1",
      name: "DroneAid workshop Dresden",
      start: "2030-06-05T10:00:00+02:00[Europe/Berlin]",
      end: "2030-06-05T17:00:00+02:00[Europe/Berlin]",
      when: "coming",
      venue: "Zentralwerk",
      city: "Dresden",
      guide: { slug: "quadrocopter", name: "Quadrocopter" },
      opens: [{ type: "guide", slug: "player", name: "Guide", data: { guide: "quadrocopter", step: 0 } }],
      attending: false,
      attendees: 0,
    });
  });

  it("P-attend: a visitor takes part once; the card says so and counts them", async () => {
    await call("/attend", ada, { event: "event.1" });
    await call("/attend", ada, { event: "event.1" });
    const [card] = (await call("/home", ada)).events;
    expect([card.attending, card.attendees]).toEqual([true, 1]);
    const [theirs] = (await call("/home", rig.user)).events;
    expect([theirs.attending, theirs.attendees]).toEqual([false, 1]);
  });

  it("P-admin: an admin makes another user admin by name; a visitor cannot; a name nobody has is refused", async () => {
    await expect(call("/admin", ada, { user: "ada" })).rejects.toThrow("ada administers no workshop on this daemon");
    await expect(call("/admin", rig.user, { user: "nobody" })).rejects.toThrow();
    const note = await call("/admin", rig.user, { user: "ada" });
    expect([note.slug, note.traits]).toEqual(["administering", ["ADMINISTERING"]]);
    const seen = await call("/home", ada);
    expect([seen.role, seen.admins.toSorted()]).toEqual(["admin", ["ada", "beef"]]);
  });

  it("P-signup: with nothing today or within three days nobody is entered; a user created while an event runs today is", async () => {
    const lin = rig.em.create(UserEntity, { slug: "lin" });
    await rig.em.flush();
    await sleep.ms(100);
    expect(await rig.entities.note.find({ user: lin.id }, { filters: { user: false } })).toEqual([]);
    const now = Temporal.Now.instant();
    await rig.literal.event({
      slug: "live",
      name: "Running now",
      start: zonedFrom(now.subtract({ minutes: 30 }), "Europe/Berlin"),
      end: zonedFrom(now.add({ minutes: 30 }), "Europe/Berlin"),
      venue: "Lab",
      city: "Hamburg",
    });
    const grace = rig.em.create(UserEntity, { slug: "grace" });
    await rig.em.flush();
    await sleep.ms(100);
    const notes = await rig.entities.note.find({ user: grace.id }, { filters: { user: false }, populate: ["literal"] });
    expect(notes.map((note) => [note.slug, note.literal.slug])).toEqual([["attending.live", "live"]]);
    expect(heard).toContain("attending.live");
    rig.em.remove(await rig.literal.findOneOrFail({ slug: "live" }));
    await rig.em.flush();
  });

  it("P-surfaces: the visitor sees every event of today large, the calendar and what is coming; the admin the modes, the table, the admins", async () => {
    const card = (slug, when, extra = {}) => ({
      slug,
      name: `Workshop ${slug}`,
      start: BERLIN("05", "10:00"),
      end: BERLIN("05", "17:00"),
      when,
      venue: "Zentralwerk",
      city: "Dresden",
      opens: [],
      attending: false,
      attendees: 2,
      ...extra,
    });
    const build = [{ type: "guide", slug: "player", name: "Guide", data: { guide: "quadrocopter", step: 0 } }];
    const events = [
      card("morning", "today", { guide: { slug: "quadrocopter", name: "Quadrocopter" }, opens: build }),
      card("evening", "today"),
      card("later", "coming", { attending: true }),
    ];
    const noop = () => Promise.resolve();
    const visitor = await renderView(
      `${PARTS}Visitor.svelte`,
      { home: { role: "visitor", events, claimable: true }, local: { month: "2026-12" }, retain: noop, act: noop, open: noop },
      { raw: true },
    );
    expect(visitor.text).toContain("today Workshop morning");
    expect(visitor.text).toContain("today Workshop evening");
    expect(visitor.text.match(/start the build/g).length).toBe(1);
    expect(visitor.text).toContain("Workshop later");
    expect(visitor.text).toContain("attending");
    expect(visitor.text).toContain("claim it");
    expect(visitor.body).toContain("December 2026");
    const admin = await renderView(
      `${PARTS}Admin.svelte`,
      {
        home: { role: "admin", events, admins: ["beef"], guides: [{ slug: "quadrocopter", name: "Quadrocopter" }], modes: [{ type: "guide", slug: "editor", name: "Guide editor", data: {} }] },
        local: { draft: { zone: "Europe/Berlin" } },
        retain: noop,
        defer: noop,
        act: noop,
        open: noop,
      },
      { raw: true },
    );
    expect(admin.text).toContain("Guide editor");
    expect(admin.text).toContain("2 attending");
    expect(admin.text).toContain("New event");
    expect(admin.text).toContain("admins beef");
    expect(admin.text).toContain("make admin");
    expect(admin.body).toContain('value="Europe/Berlin"');
    const shell = await renderView(`${HERE}buffer/Home.svelte`, { data: {} });
    expect(shell.text).toBe("…");
  });
});
