import { Dataset } from "@vivalence/typology";

export * as traits from "./traits/index.js";

export const manifest = {
  type: "topology",
  slug: "event",
  name: "Events",
  description:
    "A workshop as a literal — when it runs, where, and the guide built there, which it " +
    "uses — and a user's part in it as an ATTENDING note on it. This mount ships the kind's " +
    "root symbol, owns the events it mints, and carries the traits that write both.",
  version: "0.0.1",
  traits: ["DATASET"],
};

export const dataset = new Dataset({ symbol: "dataset/symbols" });
