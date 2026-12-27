import { HStack } from "astryx-effect/HStack.ts";
import { Link } from "astryx-effect/Link.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const LinkStyles = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 3 }).children(
    HStack(h, { gap: 4, vAlign: "center" }).children(
      Link(h, { href: "#accent" }, "Accent"),
      Link(h, { href: "#primary", color: "primary" }, "Primary"),
      Link(h, { href: "#secondary", color: "secondary" }, "Secondary"),
      Link(h, { href: "#underline", hasUnderline: true }, "Underlined"),
    ),
    HStack(h, { gap: 4, vAlign: "center" }).children(
      Link(h, { href: "#standalone", isStandalone: true }, "Standalone"),
      Link(h, { href: "#bold", weight: "semibold" }, "Semibold"),
      Link(
        h,
        {
          href: "#forgot",
          type: "supporting",
          size: "sm",
          color: "secondary",
        },
        "Forgot password?",
      ),
    ),
  );
