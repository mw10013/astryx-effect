import { HStack } from "astryx-effect/HStack.ts";
import { TreeList } from "astryx-effect/TreeList.ts";
import type * as Html from "effect/ui/html/Html";

const ITEMS = [
  {
    id: "design",
    label: "Design",
    isExpanded: true,
    children: [
      {
        id: "brand",
        label: "Brand",
        isExpanded: true,
        children: [{ id: "logo", label: "Logo" }],
      },
      { id: "icons", label: "Icons" },
    ],
  },
  { id: "research", label: "Research" },
];

export const TreeListLooks = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 6, wrap: "wrap" }).children(
    TreeList(h, {
      key: "compact",
      header: "Compact",
      density: "compact",
      items: ITEMS,
    }),
    TreeList(h, {
      key: "spacious",
      header: "Spacious, no guides",
      density: "spacious",
      variant: "noGuides",
      items: ITEMS,
    }),
  );
