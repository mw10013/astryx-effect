import { Banner } from "astryx-effect/Banner.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const BannerStatuses = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 3, width: "100%", maxWidth: 520 }).children(
    Banner(h, {
      status: "info",
      title: "Sync paused",
      description: "Syncing resumes when you are back online.",
    }),
    Banner(h, {
      status: "success",
      title: "Backup complete",
      description: "Every folder was copied at 2:00.",
    }),
    Banner(h, {
      status: "warning",
      title: "Storage almost full",
      description: "92% of your 50 GB is in use.",
    }),
    Banner(h, {
      status: "error",
      title: "Action failed",
      description: "Downloads is read-only.",
      role: "alert",
    }),
  );
