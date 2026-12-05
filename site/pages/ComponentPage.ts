import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

import { Example } from "#site/Example.ts";
import type { Showcase } from "#site/showcase.ts";

/** One component's page: its name, its description and every example. */
export const ComponentPage = <M>(h: Html.H<M>, showcase: Showcase) =>
  VStack(h, { gap: 8 }).children(
    VStack(h, { gap: 2 }).children(
      Text(h, { type: "display-2", as: "h1" }).children(showcase.name),
      Text(h, { type: "large", color: "secondary", as: "p" }).children(
        showcase.description,
      ),
    ),
    showcase.examples.map((example) =>
      VStack(h, { gap: 3, as: "section" })
        .attr("id", example.id)
        .children(
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "display-3", as: "h2" }).children(example.title),
            example.description === undefined
              ? null
              : Text(h, { type: "supporting", as: "p" }).children(
                  example.description,
                ),
          ),
          Example(h, {
            key: `${showcase.slug}/${example.id}`,
            props: {
              source: {
                _tag: "ShowcaseExample",
                slug: showcase.slug,
                id: example.id,
              },
            },
          }),
        ),
    ),
  );
