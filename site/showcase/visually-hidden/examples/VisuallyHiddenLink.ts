import { Link } from "astryx-effect/Link.ts";
import { Text } from "astryx-effect/Text.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import type * as Html from "effect/ui/html/Html";

export const VisuallyHiddenLink = <M>(h: Html.H<M>) =>
  Text(h, { as: "p" }).children(
    "Plans start at $8 a seat. ",
    Link(h, { href: "#pricing" }, [
      "Read more",
      VisuallyHidden(h).children(" about pricing"),
    ]),
  );
