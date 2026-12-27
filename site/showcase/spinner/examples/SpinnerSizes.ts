import { HStack } from "astryx-effect/HStack.ts";
import { Spinner } from "astryx-effect/Spinner.ts";
import type * as Html from "effect/ui/html/Html";

export const SpinnerSizes = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, vAlign: "center" }).children(
    Spinner(h, { size: "sm" }),
    Spinner(h, { size: "md" }),
    Spinner(h, { size: "lg" }),
    Spinner(h, { size: "xl" }),
  );
