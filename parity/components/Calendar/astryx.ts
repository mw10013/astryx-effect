import { Calendar } from "@astryxdesign/core/Calendar";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { isWeekday, loose } from "#parity/shared/astryx.ts";

import type { CalendarSpec } from "./cases.ts";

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
