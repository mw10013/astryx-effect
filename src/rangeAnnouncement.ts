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
  canceled: Schema.String,
  cleared: Schema.String,
});
type State = typeof State.Type;

const changedMessage = (previous: State | undefined, next: State) => {
  if (next.open === true && previous?.open !== true) return next.opened;
  if (previous === undefined || next.open === false) return undefined;
  if (previous.value?.key !== next.value?.key) {
    return next.value?.message ?? next.cleared;
  }
  if (previous.anchor?.key !== next.anchor?.key) {
    return next.anchor?.message ?? next.canceled;
  }
  return undefined;
};

const SpeakRange = Mount.make(
  "AstryxRangeAnnouncement.Speak",
  { args: State.fields },
  (element: HTMLElement, _args, changes) =>
    speakMessages(
      element,
      changes.pipe(
        Stream.mapAccum(
          (): State | undefined => undefined,
          (previous, next) => {
            const message = changedMessage(previous, next);
            return [next, message === undefined ? [] : [message]];
          },
        ),
      ),
    ),
);

export const RangeAnnouncement = <M>(
  h: Html.H<M>,
  {
    open,
    anchor = null,
    value = null,
    calendar = "gregory",
  }: {
    readonly open?: boolean | undefined;
    readonly anchor?: DateTime.DateTime | null | undefined;
    readonly value?:
      | { readonly start: DateTime.DateTime; readonly end: DateTime.DateTime }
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
  const range =
    value === null
      ? undefined
      : DateTime.isGreaterThan(value.start, value.end)
        ? {
            start: DateTime.removeTime(value.end),
            end: DateTime.removeTime(value.start),
          }
        : {
            start: DateTime.removeTime(value.start),
            end: DateTime.removeTime(value.end),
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
        value:
          range === undefined
            ? undefined
            : {
                key: `${DateTime.formatIsoDateUtc(range.start)}/${DateTime.formatIsoDateUtc(range.end)}`,
                message: messages.rangeSelected
                  .replace("{start}", DateTime.formatIntl(range.start, format))
                  .replace("{end}", DateTime.formatIntl(range.end, format)),
              },
        canceled: messages.rangeCanceled,
        cleared: messages.rangeCleared,
      }),
    );
};
