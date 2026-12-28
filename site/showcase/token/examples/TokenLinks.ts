import { Token } from "astryx-effect/Token.ts";
import type * as Html from "effect/ui/html/Html";
export const TokenLinks = <M>(h: Html.H<M>) =>
  Token(h, {
    label: "Sprint board",
    color: "blue",
    href: "/templates/kanban-board",
  });
