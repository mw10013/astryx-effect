import { Banner } from "astryx-effect/Banner.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const BannerDetails = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: "100%", maxWidth: 520 }).children(
    Banner(h, {
      status: "error",
      title: "3 files failed to upload",
      elevation: "low",
      collapsible: true,
      children: VStack(h, { gap: 1 }).children(
        Text(h, { type: "code" }).children("model-001.png"),
        Text(h, { type: "code" }).children("model-002.png"),
        Text(h, { type: "code" }).children("notes.md"),
      ),
    }),
    Banner(h, {
      status: "warning",
      container: "section",
      title: "Scheduled maintenance on Sunday at 2:00",
    }),
  );
