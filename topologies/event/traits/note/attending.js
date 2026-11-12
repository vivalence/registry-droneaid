import { traits } from "@vivalence/typology";
import * as shapes from "../../schematics.js";

export const ATTENDING = traits.define("ATTENDING", {
  schematic: shapes.ATTENDING,
  repository: {
    async attend(user, event) {
      if (event.ontology !== "event") {
        throw new Error(`[event] "${event.slug}" is a ${event.ontology}, not an event`);
      }
      const held = await this.findOne(
        { user: user.id, literal: event.id, traits: "ATTENDING" },
        { filters: { user: false } },
      );
      if (held !== null) return held;
      const note = this.create({
        slug: `attending.${event.slug}`,
        daemon: event.daemon,
        user: user.id,
        literal: event.id,
        traits: ["ATTENDING"],
        trait: { ATTENDING: {} },
      });
      await this.em.flush();
      return note;
    },

    attendance() {
      return this.find({ traits: "ATTENDING" }, { filters: { user: false } });
    },
  },
});
