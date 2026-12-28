import { Markdown } from "astryx-effect/Markdown.ts";
import type * as Html from "effect/ui/html/Html";

const README = `# canvas-editor

A small, embeddable vector canvas. **Draw** shapes, _group_ them, and serialise
the result with \`toJSON()\`.

## Usage

\`\`\`ts
const canvas = new Canvas(document.querySelector("#root"));
canvas.add({ kind: "rect", x: 0, y: 0, width: 120, height: 80 });
\`\`\`

## Status

| Area | State | Notes |
| --- | :-: | --- |
| Rendering | Stable | Redraws only what changed |
| Plugins | Beta | The API may change before 1.0 |

## Contributing

- [x] One change per pull request
- [ ] A test that fails without it

> Issues tagged \`good first issue\` are a good place to start.`;

export const MarkdownReadme = <M>(h: Html.H<M>) =>
  Markdown(h, {
    key: "readme",
    children: README,
    headingLevelStart: 3,
    contentWidth: 560,
    contentAlign: "center",
  });
