import { HStack } from "astryx-effect/HStack.ts";
import { Link } from "astryx-effect/Link.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

import { Example } from "#site/Example.ts";
import { templateFullHref } from "#site/routes.ts";
import type { Template } from "#site/templates.ts";

/** One template's page: its name, its description and the template, framed. */
export const TemplatePage = <M>(h: Html.H<M>, template: Template) =>
  VStack(h, { gap: 6 }).children(
    HStack(h, {
      gap: 4,
      vAlign: "end",
      justify: "between",
      wrap: "wrap",
    }).children(
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "display-2", as: "h1" }).children(template.name),
        Text(h, { type: "large", color: "secondary", as: "p" }).children(
          template.description,
        ),
      ),
      Link(h, { href: templateFullHref(template.slug) }, "Open full window"),
    ),
    Example(h, {
      key: `template/${template.slug}`,
      props: { source: { _tag: "Template", slug: template.slug } },
    }),
  );
