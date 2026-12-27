import { Timestamp } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const TimestampLive = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 2 }).children(
    Timestamp(h, {
      key: "launch",
      value: "2026-02-19T17:00:00Z",
      format: "relative",
    }),
    Timestamp(h, {
      key: "deploy",
      value: "2026-12-01T09:00:00Z",
      format: "relative",
      isLive: true,
    }),
  );
