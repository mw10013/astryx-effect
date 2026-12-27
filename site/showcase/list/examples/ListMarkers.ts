import { HStack } from "astryx-effect/HStack.ts";
import { List } from "astryx-effect/List.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

const STEPS = [
  { label: "Install the package" },
  { label: "Import the component" },
  { label: "Draw it in a view" },
];

export const ListMarkers = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 6, wrap: "wrap", hAlign: "center" }).children(
    List(
      h,
      {
        listStyle: "disc",
        density: "compact",
        header: Text(h, { type: "label" }).children("Bullets"),
      },
      STEPS,
    ),
    List(
      h,
      {
        listStyle: "decimal",
        density: "compact",
        header: Text(h, { type: "label" }).children("Numbered"),
      },
      STEPS,
    ),
    List(
      h,
      {
        listStyle: "decimal",
        start: 4,
        density: "compact",
        header: Text(h, { type: "label" }).children("From 4"),
      },
      STEPS,
    ),
  );
