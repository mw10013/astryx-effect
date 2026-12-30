import type * as Html from "effect/ui/html/Html";

import { VisuallyHidden } from "./VisuallyHidden.ts";

/** A polite live region. Keep it mounted while the app updates its message. */
export const Announcement = <M>(
  h: Html.H<M>,
  { message }: { readonly message: string | undefined },
) =>
  VisuallyHidden(h)
    .attrs({ role: "status", "aria-atomic": "true" })
    .children(message);
