import { v } from "@vivalence/typology";

export const SCHEDULED = v
  .object({
    start: v
      .zoned()
      .desc("when it opens, wall clock and zone")
      .example("2026-12-05T10:00:00+01:00[Europe/Berlin]"),
    end: v
      .zoned()
      .desc("when it closes, wall clock and zone")
      .example("2026-12-05T17:00:00+01:00[Europe/Berlin]"),
  })
  .desc("when the event runs");

export const SITED = v
  .object({
    venue: v.string({ minLength: 1 }).desc("the house or the room").example("Zentralwerk"),
    address: v
      .string({ minLength: 1 })
      .optional()
      .desc("street and postcode")
      .example("Riesaer Str. 32, 01127 Dresden"),
    city: v.string({ minLength: 1 }).desc("the city").example("Dresden"),
  })
  .desc("where the event runs");

export const ATTENDING = v.object({}).desc("the note's user takes part in the note's event");

export const EVENT = v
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
    start: SCHEDULED.properties.start,
    end: SCHEDULED.properties.end,
    venue: SITED.properties.venue,
    address: SITED.properties.address,
    city: SITED.properties.city,
    guide: v
      .string({ minLength: 1 })
      .optional()
      .desc("the guide built there, by slug; absent is none")
      .example("quadrocopter"),
  })
  .desc("an event set whole");
