import { Card } from "astryx-effect/Card.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

import { componentHref } from "#site/routes.ts";
import { SHOWCASES } from "#site/showcase.ts";

/** The site's front page: what the package is, and every component. */
export const Home = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 8 }).children(
    VStack(h, { gap: 2 }).children(
      Text(h, { type: "display-2", as: "h1" }).children("astryx-effect"),
      Text(h, { type: "large", color: "secondary", as: "p" }).children(
        "Astryx's components as Effect UI view functions: Astryx's props and look, with the Effect UI kit's behavior.",
      ),
    ),
    VStack(h, { gap: 3, as: "ul" }).children(
      SHOWCASES.map((showcase) =>
        h.li.children(
          h.a
            .attr("href", componentHref(showcase.slug))
            .children(
              Card(h, { padding: 4 }).children(
                VStack(h, { gap: 1 }).children(
                  Text(h, { type: "label", weight: "semibold" }).children(
                    showcase.name,
                  ),
                  Text(h, { type: "supporting" }).children(
                    showcase.description,
                  ),
                ),
              ),
            ),
        ),
      ),
    ),
  );
