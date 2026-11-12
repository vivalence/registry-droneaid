import { Vector } from "@vivalence/typology";
import { nearest } from "./calendar.js";

export const twitch = new Vector().open("/after/user/create", (ctx) =>
  ctx.datamap.shard.scope(async () => {
    ctx.entities.em.setFilterParams("daemon", { daemon: ctx.mode.daemon });
    const event = nearest(await ctx.entities.literal.calendar(), Temporal.Now.instant());
    if (event === undefined) return;
    await ctx.entities.note.attend(ctx.input.entity, event);
  }),
);
