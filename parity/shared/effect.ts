import * as DateTime from "effect/DateTime";

export const day = (iso: string) => DateTime.makeUnsafe(`${iso}T00:00:00Z`);
export const optionalDay = (iso: string | undefined) =>
  iso === undefined ? undefined : day(iso);

export const isWeekday = (date: DateTime.Utc) => {
  const weekDay = DateTime.getPartUtc(date, "weekDay");
  return weekDay !== 0 && weekDay !== 6;
};
