import { Button } from "astryx-effect/Button.ts";
import { ButtonGroup } from "astryx-effect/ButtonGroup.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import type * as Html from "effect/ui/html/Html";
import { ExternalLink } from "lucide-static";
const open = svg(ExternalLink);
export const ButtonGroupLinks = <M>(h: Html.H<M>) =>
  ButtonGroup(
    h,
    {
      key: "explorer",
      label: "File explorer",
      size: "sm",
      props: { items: [{ value: "preview" }, { value: "full" }] },
    },
    (member) => [
      Button(h, {
        buttonGroup: member("preview"),
        label: "Preview File Explorer",
        children: "Preview",
        href: "/templates/file-explorer",
      }),
      IconButton(h, {
        buttonGroup: member("full"),
        label: "Open File Explorer in a new tab",
        href: "/templates/file-explorer/full",
        target: "_blank",
        rel: "noopener",
        icon: Icon(h, { icon: open, size: "sm" }),
      }),
    ],
  );
