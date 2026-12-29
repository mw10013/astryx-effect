import { HStack } from "astryx-effect/HStack.ts";
import { Timer } from "astryx-effect/Timer.ts";
import type * as Html from "effect/ui/html/Html";

export const TimerFormats = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4 }).children(
    Timer(h, { key: "elapsed" }),
    Timer(h, { key: "clock", format: "clock" }),
  );
