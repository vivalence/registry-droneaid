export const zoneOf = (zoned) => zoned.slice(zoned.indexOf("[") + 1, zoned.indexOf("]"));

export const instantOf = (zoned) => new Date(zoned.slice(0, zoned.indexOf("[")));

export const plainOf = (zoned) => zoned.slice(0, 16);

export const datetime = (plain) => (plain.length === 16 ? `${plain}:00` : plain);

export const dayOf = (zoned) => zoned.slice(0, 10);

export const monthOf = (day) => day.slice(0, 7);

export const localDay = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const formatted = (zoned, options) =>
  new Intl.DateTimeFormat(undefined, { timeZone: zoneOf(zoned), ...options }).format(
    instantOf(zoned),
  );

export const day = (zoned) =>
  formatted(zoned, { weekday: "short", day: "numeric", month: "short" });

export const clock = (zoned) => formatted(zoned, { hour: "2-digit", minute: "2-digit" });

export const hours = (event) =>
  dayOf(event.start) === dayOf(event.end)
    ? `${day(event.start)} · ${clock(event.start)}–${clock(event.end)}`
    : `${day(event.start)} ${clock(event.start)} – ${day(event.end)} ${clock(event.end)}`;

export const titled = (month) =>
  new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

export const shifted = (month, by) => {
  const moved = new Date(`${month}-01T00:00:00Z`);
  moved.setUTCMonth(moved.getUTCMonth() + by);
  return moved.toISOString().slice(0, 7);
};

export const weeks = (month) => {
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = (first.getUTCDay() + 6) % 7;
  const length = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`),
  ];
  const padded = [...cells, ...Array.from({ length: (7 - (cells.length % 7)) % 7 }, () => null)];
  return Array.from({ length: padded.length / 7 }, (_, row) => padded.slice(row * 7, row * 7 + 7));
};

export const spans = (event, date) => dayOf(event.start) <= date && date <= dayOf(event.end);
