import { Spinner } from "astryx-effect/Spinner.ts";
import type * as Html from "effect/ui/html/Html";

export const SpinnerLabel = <M>(h: Html.H<M>) =>
  Spinner(h, { size: "xl", label: "Loading your stash" });
