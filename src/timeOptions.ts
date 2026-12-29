import type { DateTimeInputTimeOptionInterval } from "@astryxdesign/core/DateTimeInput";
import * as TimeField from "effect/ui/kit/TimeField";

import { LOCALE } from "./locale.ts";

const pad = (n: number) => String(n).padStart(2, "0");
export const timeOptions = (
  interval: DateTimeInputTimeOptionInterval,
  {
    hourCycle,
    seconds,
  }: Pick<TimeField.TimeFieldProps, "hourCycle" | "seconds">,
) =>
  Array.from({ length: 1440 / interval }, (_, index) => {
    const minutes = index * interval;
    const value = TimeField.TimeOfDay.make(
      `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`,
    );
    return {
      value,
      label: TimeField.formatTimeOfDay(value, {
        locale: LOCALE,
        hourCycle,
        seconds,
      }),
    };
  });
