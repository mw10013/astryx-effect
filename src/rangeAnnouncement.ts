import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";

import { speakMessages } from "./Announcement.ts";
import { dateMessagesOf } from "./dateMessages.ts";
import { localeOf } from "./locale.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

const Notice = Schema.Struct({
  key: Schema.String,
  message: Schema.String,
});

const State = Schema.Struct({
  open: Schema.optional(Schema.Boolean),
  opened: Schema.String,
  anchor: Schema.optional(Notice),
  value: Schema.optional(Notice),
  picked: Schema.optional(
    Schema.Struct({ ...Notice.fields, occasion: Schema.Number }),
  ),
  canceled: Schema.String,
  cleared: Schema.String,
});
type State = typeof State.Type;

const changedMessage = (previous: State | undefined, next: State) => {
  if (next.open === true && previous?.open !== true) return next.opened;
  if (previous === undefined || next.open === false) return undefined;
  if (
    next.picked !== undefined &&
    previous.picked?.occasion !== next.picked.occasion
  ) {
    return next.picked.message;
  }
  if (previous.value?.key !== next.value?.key) {
    if (next.value !== undefined && next.value.key === next.picked?.key)
      return undefined;
    return next.value?.message ?? next.cleared;
  }
  if (previous.anchor?.key !== next.anchor?.key) {
    return next.anchor?.message ?? next.canceled;
  }
  return undefined;
};

export const SpeakRange = Mount.make(
  "AstryxRangeAnnouncement.Speak",
  { args: State.fields },
  (element: HTMLElement, _args, changes) =>
    speakMessages(
      element,
      changes.pipe(
        Stream.mapAccum(
          (): State | undefined => undefined,
          (previous, next) => {
            if (previous?.open === true && next.open === false) {
              return [next, [undefined]];
            }
            const message = changedMessage(previous, next);
            return [next, message === undefined ? [] : [message]];
          },
        ),
      ),
    ),
);

interface Dates {
  readonly start: DateTime.DateTime;
  readonly end: DateTime.DateTime;
}

export const RangeAnnouncement = <M>(
  h: Html.H<M>,
  {
    open,
    anchor = null,
    value = null,
    picked = null,
    calendar = "gregory",
  }: {
    readonly open?: boolean | undefined;
    readonly anchor?: DateTime.DateTime | null | undefined;
    readonly value?: Dates | null | undefined;
    readonly picked?:
      | (Dates & { readonly occasion: number })
      | null
      | undefined;
    readonly calendar?: "gregory" | "persian" | undefined;
  },
) => {
  const messages = dateMessagesOf(h);
  const format = new Intl.DateTimeFormat(localeOf(h), {
    calendar,
    dateStyle: "full",
    timeZone: "UTC",
  });
  const selectionNotice = (dates: Dates) => {
    const first = DateTime.removeTime(dates.start);
    const last = DateTime.removeTime(dates.end);
    const ordered = DateTime.isGreaterThan(first, last)
      ? ([last, first] as const)
      : ([first, last] as const);
    const [start, end] = ordered;
    return {
      key: `${DateTime.formatIsoDateUtc(start)}/${DateTime.formatIsoDateUtc(end)}`,
      message: messages.rangeSelected
        .replace("{start}", DateTime.formatIntl(start, format))
        .replace("{end}", DateTime.formatIntl(end, format)),
    };
  };
  return VisuallyHidden(h)
    .attrs({ role: "status", "aria-atomic": "true" })
    .onMount(
      SpeakRange({
        open,
        opened: messages.rangeOpened,
        anchor:
          anchor === null
            ? undefined
            : {
                key: DateTime.formatIsoDateUtc(anchor),
                message: messages.rangeStarted.replace(
                  "{date}",
                  DateTime.formatIntl(anchor, format),
                ),
              },
        value: value === null ? undefined : selectionNotice(value),
        picked:
          picked === null
            ? undefined
            : { ...selectionNotice(picked), occasion: picked.occasion },
        canceled: messages.rangeCanceled,
        cleared: messages.rangeCleared,
      }),
    );
};
