import { Badge } from "astryx-effect/Badge.ts";
import { Card } from "astryx-effect/Card.ts";
import { TreeList } from "astryx-effect/TreeList.ts";
import type * as Html from "effect/ui/html/Html";

export const TreeListLinks = <M>(h: Html.H<M>) =>
  Card(h, { width: 360, maxWidth: "100%", padding: 2 }).children(
    TreeList(h, {
      header: "Documentation",
      items: [
        {
          id: "effect",
          label: "Effect",
          description: "The runtime the components draw with",
          isExpanded: true,
          children: [
            {
              id: "effect-site",
              label: "Website",
              href: "https://effect.website",
              target: "_blank",
            },
            {
              id: "effect-source",
              label: "Source",
              description: "On GitHub",
              href: "https://github.com/Effect-TS/effect",
              target: "_blank",
              endContent: Badge(h, { label: "New", variant: "info" }),
            },
          ],
        },
        {
          id: "astryx",
          label: "Astryx",
          description: "The design system this site ports",
          href: "https://github.com/meta/astryx",
          target: "_blank",
        },
      ],
    }),
  );
