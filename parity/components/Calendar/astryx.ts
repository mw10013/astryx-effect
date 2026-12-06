import { Calendar } from "@astryxdesign/core/Calendar";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { CalendarSpec } from "./cases.ts";

const isWeekday = (date: Date) => date.getDay() !== 0 && date.getDay() !== 6;

const toAstryxCalendarProps = ({
  month,
  isWeekdaysOnly,
  value,
  ...spec
}: CalendarSpec) => ({
  ...spec,
  value: value ?? null,
  focusDate: month,
  dateConstraints: isWeekdaysOnly === true ? [isWeekday] : undefined,
  onChange: () => undefined,
  onFocusDateChange: () => undefined,
});

export const renderers: Renderers = {
  Calendar: (node) =>
    createElement(loose(Calendar), toAstryxCalendarProps(node.props)),
};
