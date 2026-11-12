import { v, Vector } from "@vivalence/typology";
import { when } from "../calendar.js";

const administers = (administrators, user) =>
  administrators.some((note) => note.user.id === user.id);

const opening = (ctx, type, slug, data) =>
  ctx.modes[type]?.[slug] === undefined
    ? []
    : [{ type, slug, name: ctx.modes[type][slug].manifest.name, data }];

const card = (ctx, event, notes, now) => {
  const guide = event.uses.getItems().find((used) => used.ontology === "guide");
  return {
    slug: event.slug,
    name: event.trait.LABELED.name,
    ...(event.trait.LABELED.description === undefined
      ? {}
      : { description: event.trait.LABELED.description }),
    start: event.trait.SCHEDULED.start,
    end: event.trait.SCHEDULED.end,
    when: when(event, now),
    venue: event.trait.SITED.venue,
    ...(event.trait.SITED.address === undefined ? {} : { address: event.trait.SITED.address }),
    city: event.trait.SITED.city,
    ...(guide === undefined ? {} : { guide: { slug: guide.slug, name: guide.trait.LABELED.name } }),
    opens:
      guide === undefined ? [] : opening(ctx, "guide", "player", { guide: guide.slug, step: 0 }),
    attending: notes.some((note) => note.user.id === ctx.user.id),
    attendees: notes.length,
  };
};

const zoned = (plain, zone) => Temporal.PlainDateTime.from(plain).toZonedDateTime(zone).toString();

const admitted = async (ctx, next) => {
  if (!administers(await ctx.entities.note.administrators(), ctx.user)) {
    throw new Error(`[workshop] ${ctx.user.slug} administers no workshop on this daemon`);
  }
  return await next();
};

export const aperture = new Vector()
  .open(
    {
      nature: "/home",
      valence:
        "What the caller's home shows: every event of the daemon as a card, by the instant it " +
        "opens, each with the mode that builds its guide, and the caller's role — an admin also " +
        "gets the admins, the guides and the modes to open, a visitor whether the workshop is " +
        "still unclaimed.",
      input: v.object({}).example({}),
    },
    async (ctx) => {
      const administrators = await ctx.entities.note.administrators();
      const attendance = await ctx.entities.note.attendance();
      const now = Temporal.Now.instant();
      const events = (await ctx.entities.literal.calendar()).map((event) =>
        card(
          ctx,
          event,
          attendance.filter((note) => note.literal.id === event.id),
          now,
        ),
      );
      if (!administers(administrators, ctx.user)) {
        return { role: "visitor", events, claimable: administrators.length === 0 };
      }
      const guides = await ctx.entities.literal.find(
        { ontology: "guide" },
        { orderBy: { slug: "asc" } },
      );
      return {
        role: "admin",
        events,
        admins: administrators.map((note) => note.user.slug),
        guides: guides.map((guide) => ({ slug: guide.slug, name: guide.trait.LABELED.name })),
        modes: [
          ["guide", "editor"],
          ["model", "editor"],
          ["guide", "player"],
        ].flatMap(([type, slug]) => opening(ctx, type, slug, {})),
      };
    },
  )
  .open(
    {
      nature: "/attend",
      valence: "The caller takes part in an event, once.",
      input: v
        .object({
          event: v.string({ minLength: 1 }).desc("the event, by slug").example("event.1"),
        })
        .example({ event: "event.1" }),
    },
    async (ctx) =>
      ctx.entities.note.attend(
        ctx.user,
        await ctx.entities.literal.findOneOrFail({ slug: ctx.input.event }),
      ),
  )
  .open(
    {
      nature: "/claim",
      valence: "The caller becomes the admin of this daemon's workshops while it has none.",
      input: v.object({}).example({}),
    },
    async (ctx) => {
      if ((await ctx.entities.note.administrators()).length > 0) {
        throw new Error("[workshop] this daemon's workshops already have an admin");
      }
      return ctx.entities.note.administer(ctx.user, ctx.mode.entity.daemon);
    },
  );

aperture
  .branch({
    nature: "/event",
    valence:
      "An admin sets an event whole: its name, its hours on the wall clock of a zone, its " +
      "place, the guide built there. No slug mints the next free event.N.",
    input: v
      .object({
        slug: v
          .string({ minLength: 1 })
          .optional()
          .desc("the event to set; absent mints the next free event.N")
          .example("event.1"),
        name: v.string({ minLength: 1 }).desc("its name").example("DroneAid workshop Dresden"),
        description: v
          .string({ minLength: 1 })
          .optional()
          .desc("one line under the name")
          .example("Build a PT10 in a day"),
        start: v.datetime().desc("when it opens, wall clock").example("2026-12-05T10:00:00"),
        end: v.datetime().desc("when it closes, wall clock").example("2026-12-05T17:00:00"),
        zone: v
          .string({ minLength: 1 })
          .desc("the zone of the wall clock")
          .example("Europe/Berlin"),
        venue: v.string({ minLength: 1 }).desc("the house or the room").example("Zentralwerk"),
        address: v
          .string({ minLength: 1 })
          .optional()
          .desc("street and postcode")
          .example("Riesaer Str. 32, 01127 Dresden"),
        city: v.string({ minLength: 1 }).desc("the city").example("Dresden"),
        guide: v
          .string({ minLength: 1 })
          .optional()
          .desc("the guide built there, by slug; absent is none")
          .example("quadrocopter"),
      })
      .example({
        name: "DroneAid workshop Dresden",
        start: "2026-12-05T10:00:00",
        end: "2026-12-05T17:00:00",
        zone: "Europe/Berlin",
        venue: "Zentralwerk",
        city: "Dresden",
        guide: "quadrocopter",
      }),
  })
  .use(admitted)
  .do((ctx) => {
    const { start, end, zone, ...rest } = ctx.input;
    return ctx.entities.literal.event({
      ...rest,
      start: zoned(start, zone),
      end: zoned(end, zone),
    });
  });

aperture
  .branch({
    nature: "/admin",
    valence: "An admin makes another user an admin of this daemon's workshops, by name.",
    input: v
      .object({ user: v.string({ minLength: 1 }).desc("the user, by slug").example("ada") })
      .example({ user: "ada" }),
  })
  .use(admitted)
  .do(async (ctx) =>
    ctx.entities.note.administer(
      await ctx.entities.user.findOneOrFail({ slug: ctx.input.user }, { filters: { user: false } }),
      ctx.mode.entity.daemon,
    ),
  );
