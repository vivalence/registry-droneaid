import { v, mime } from "@vivalence/typology";

export * as traits from "./traits/index.js";
export { aperture } from "./aperture/index.js";
export { twitch } from "./twitch.js";

export const manifest = {
  type: "home",
  slug: "workshop",
  name: "Workshop",
  version: "0.0.1",
  description:
    "Where a terminal lands on the DroneAid daemon. A visitor sees today's workshop large " +
    "when there is one, the calendar and every event with its place, its hours and the guide " +
    "built there; an admin opens the guide editor, the model editor and the guide player, and " +
    "sets the events and the admins. A user who signs up is entered for today's workshop, else " +
    "the next within three days. The first user to claim an unclaimed workshop is its admin.",
  traits: ["SURFACED", "EXPOSED", "TWITCHY"],
};

export const buffer = v.buffer({
  data: {
    month: v
      .string({ pattern: "^\\d{4}-\\d{2}$" })
      .optional()
      .desc("the month the calendar shows; absent is the month of the next event")
      .example("2026-12"),
    draft: v
      .record(v.string(), v.string())
      .optional()
      .desc("the event form an admin has open, field by field; absent is no form")
      .example({
        name: "DroneAid workshop Dresden",
        start: "2026-12-05T10:00",
        zone: "Europe/Berlin",
      }),
    nominee: v
      .string()
      .optional()
      .desc("the name an admin typed to make an admin; absent is an empty field")
      .example("ada"),
  },
});

export const surfaces = [{ slug: "workshop", mount: "buffer/Home.svelte", mime: mime.dom.svelte }];
