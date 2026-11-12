import { traits } from "@vivalence/typology";
import * as shapes from "../../schematics.js";

const checked = (shape, value, what) => {
  if (shape.check(value)) return value;
  const faults = [...shape.errors(value)].map(
    (error) => `${error.instancePath || "/"} ${error.message}`,
  );
  throw new Error(`[event] not ${what}: ${faults.join("; ")}`);
};

const instant = (zoned) => Temporal.ZonedDateTime.from(zoned).epochMilliseconds;

const next = async (literals) => {
  const taken = new Set(
    (await literals.find({ slug: { $like: "event.%" } })).map((held) => held.slug),
  );
  return Array.from({ length: taken.size + 1 }, (_, index) => `event.${index + 1}`).find(
    (slug) => !taken.has(slug),
  );
};

const minted = async (literals, slug) => {
  const root = await literals.entities.symbol.findOne({ slug: "event" });
  if (root === null) throw new Error(`[event] no symbol "event" — mount @droneaid/topology/event`);
  const event = literals.create({
    slug: slug ?? (await next(literals)),
    daemon: root.daemon,
    mode: root.mode,
    traits: [],
    trait: {},
  });
  event.symbols.add(root);
  return event;
};

const guided = async (literals, guide) => {
  if (guide === undefined) return [];
  const built = await literals.findOne({ slug: guide });
  if (built === null) throw new Error(`[event] no guide "${guide}" in this daemon`);
  if (built.ontology !== "guide") {
    throw new Error(`[event] "${guide}" is a ${built.ontology}, not a guide`);
  }
  return [built];
};

export const SCHEDULED = traits.define("SCHEDULED", {
  schematic: shapes.SCHEDULED,
  repository: {
    async event(input) {
      const { slug, name, description, start, end, venue, address, city, guide } = checked(
        shapes.EVENT,
        input,
        "an event",
      );
      if (instant(end) <= instant(start))
        throw new Error(`[event] it ends at ${end}, before it opens`);
      const held = slug === undefined ? null : await this.findOne({ slug }, { populate: ["uses"] });
      if (held !== null && held.ontology !== "event") {
        throw new Error(`[event] "${slug}" is a ${held.ontology}, not an event`);
      }
      const built = await guided(this, guide);
      const set = {
        LABELED: { name, ...(description === undefined ? {} : { description }) },
        SCHEDULED: { start, end },
        SITED: { venue, city, ...(address === undefined ? {} : { address }) },
      };
      const event = held ?? (await minted(this, slug));
      event.traits = [
        ...event.traits.filter((name) => !Object.hasOwn(set, name)),
        ...Object.keys(set),
      ];
      event.trait = {
        ...Object.fromEntries(
          Object.entries(event.trait).filter(([name]) => !Object.hasOwn(set, name)),
        ),
        ...set,
      };
      event.uses.set([
        ...event.uses.getItems().filter((used) => used.ontology !== "guide"),
        ...built,
      ]);
      await this.em.flush();
      return event;
    },

    async calendar() {
      const events = await this.find({ ontology: "event" }, { populate: ["uses"] });
      return events.toSorted(
        (one, other) => instant(one.trait.SCHEDULED.start) - instant(other.trait.SCHEDULED.start),
      );
    },
  },
});
