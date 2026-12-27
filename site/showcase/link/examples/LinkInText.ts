import { Link } from "astryx-effect/Link.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const LinkInText = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 3, maxWidth: 420 }).children(
    Text(h, { as: "p" }).children(
      "Read the ",
      Link(h, { href: "#guide" }, "getting started guide"),
      " before you set up a project.",
    ),
    Text(h, { as: "p" }).children(
      "The source lives ",
      Link(
        h,
        { href: "https://github.com/meta/astryx", isExternalLink: true },
        "on GitHub",
      ),
      ".",
    ),
    Text(h, { as: "p" }).children(
      "Billing is ",
      Link(h, { href: "#billing", isDisabled: true }, "not available"),
      " on the free plan.",
    ),
  );
