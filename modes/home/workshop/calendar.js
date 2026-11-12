export const opens = (event) => Temporal.ZonedDateTime.from(event.trait.SCHEDULED.start);

export const closes = (event) => Temporal.ZonedDateTime.from(event.trait.SCHEDULED.end);

export const today = (event, now) => {
  const day = now.toZonedDateTimeISO(opens(event).timeZoneId).toPlainDate();
  return (
    Temporal.PlainDate.compare(opens(event).toPlainDate(), day) <= 0 &&
    Temporal.PlainDate.compare(day, closes(event).toPlainDate()) <= 0
  );
};

export const past = (event, now) => Temporal.Instant.compare(closes(event).toInstant(), now) < 0;

export const ahead = (event, now) =>
  Temporal.Instant.compare(now, opens(event).toInstant()) < 0 &&
  Temporal.Instant.compare(opens(event).toInstant(), now.add({ hours: 72 })) <= 0;

export const when = (event, now) =>
  [
    [today, "today"],
    [past, "past"],
    [() => true, "coming"],
  ].find(([holds]) => holds(event, now))[1];

export const nearest = (events, now) =>
  events.find((event) => today(event, now)) ?? events.find((event) => ahead(event, now));
