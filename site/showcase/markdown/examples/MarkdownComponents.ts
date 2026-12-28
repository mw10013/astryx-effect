import { Banner } from "astryx-effect/Banner.ts";
import { Link } from "astryx-effect/Link.ts";
import { Markdown, markdownIsland } from "astryx-effect/Markdown.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";

const SOURCE = `Fixed in #42 and #57, which is now :Status[stable].

::Notice{title="Upgrade before 1.0"}

Read [the guide](https://example.com/guide) for the rest.`;

export const MarkdownComponents = <M>(h: Html.H<M>) =>
  Markdown(h, {
    children: SOURCE,
    components: {
      link: (h, { href }, content) =>
        Link(
          h,
          { href, label: "", isExternalLink: true },
          h.span.children(content),
        ),
    },
    inlinePlugins: [
      {
        pattern: /#(?<issue>\d+)/gu,
        render: (h, match) =>
          Link(
            h,
            {
              href: `https://example.com/issues/${match.groups?.issue ?? ""}`,
              label: "",
            },
            match[0],
          ),
      },
    ],
    inlineIslands: {
      Status: markdownIsland(Schema.Struct({}), (h, _attributes, content) =>
        Text(h, { weight: "semibold", color: "accent" }).children(content),
      ),
    },
    islands: {
      Notice: markdownIsland(
        Schema.Struct({ title: Schema.String }),
        (h, { title }) => Banner(h, { status: "info", title }),
      ),
    },
  });
