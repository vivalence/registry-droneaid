import { traits, v } from "@vivalence/typology";

export const ADMINISTERING = traits.define("ADMINISTERING", {
  schematic: v.object({}).desc("the note's user runs this daemon's workshops"),
  repository: {
    async administer(user, daemon) {
      const held = await this.findOne(
        { user: user.id, traits: "ADMINISTERING" },
        { filters: { user: false } },
      );
      if (held !== null) return held;
      const note = this.create({
        slug: "administering",
        daemon,
        user: user.id,
        traits: ["ADMINISTERING"],
        trait: { ADMINISTERING: {} },
      });
      await this.em.flush();
      return note;
    },

    administrators() {
      return this.find(
        { traits: "ADMINISTERING" },
        { filters: { user: false }, populate: ["user"] },
      );
    },
  },
});
