import { File as FileSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  TreeListItemData,
  TreeListLookProps,
} from "#astryx-effect/TreeList.ts";
import type { Case, Node } from "#parity/cases.ts";
import { STATES } from "#parity/shared/cases.ts";

const File = svg(FileSvg);

export type TreeItemCase = Omit<
  TreeListItemData<never>,
  "startContent" | "endContent" | "children" | "onPress" | "xstyle"
> & {
  readonly startContent?: Glyph | undefined;
  readonly endContent?: string | undefined;
  readonly children?: readonly TreeItemCase[] | undefined;
  readonly isPressable?: boolean | undefined;
};
type TreeListProps = Omit<TreeListLookProps<never>, "items" | "xstyle"> & {
  readonly items: readonly TreeItemCase[];
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TreeList: {
      readonly props: TreeListProps;
      readonly children: readonly [];
    };
  }
}

const WIDTH = 300;

const treeList = (props: TreeListProps): Node => ({
  component: "TreeList",
  props,
  children: [],
});

const NESTED: readonly TreeItemCase[] = [
  {
    id: "src",
    label: "src",
    isExpanded: true,
    children: [
      {
        id: "components",
        label: "components",
        isExpanded: true,
        children: [
          { id: "app", label: "App.ts" },
          {
            id: "nav",
            label: "nav",
            isExpanded: true,
            children: [{ id: "side", label: "SideNav.ts" }],
          },
        ],
      },
      { id: "index", label: "index.ts" },
    ],
  },
  { id: "public", label: "public", children: [{ id: "icon", label: "icon" }] },
  {
    id: "docs",
    label: "docs",
    isExpanded: true,
    children: [{ id: "readme", label: "README.md" }],
  },
];

const CONTENTS: readonly TreeItemCase[] = [
  {
    id: "folder",
    label: "Folder",
    description: "Two files",
    startContent: File,
    endContent: "2",
    isExpanded: true,
    children: [
      {
        id: "long",
        label: "A label that runs past the end of its row and wraps",
        description: "And a description that wraps too, under the label",
        startContent: File,
        endContent: "New",
      },
      { id: "press", label: "Pressable", isPressable: true, endContent: "1" },
      { id: "link", label: "Link", href: "#link", startContent: File },
    ],
  },
];

const kinds = (
  look: Pick<TreeItemCase, "isSelected" | "isDisabled"> = {},
): readonly TreeItemCase[] => [
  {
    id: "folder",
    label: "Folder",
    isExpanded: true,
    ...look,
    children: [
      { id: "plain-first", label: "Plain first", ...look },
      { id: "press", label: "Pressable", isPressable: true, ...look },
      { id: "plain", label: "Plain", description: "With text", ...look },
      { id: "link", label: "Link", href: "#link", ...look },
    ],
  },
];

export const cases: readonly Case[] = [
  ...(["compact", "balanced", "spacious"] as const).flatMap((density) =>
    (["lineGuides", "noGuides"] as const).map((variant): Case => ({
      id: `tree-list-${density}-${variant}`,
      width: WIDTH,
      node: treeList({ density, variant, items: NESTED }),
    })),
  ),
  ...(["compact", "balanced", "spacious"] as const).map((density): Case => ({
    id: `tree-list-content-${density}`,
    width: WIDTH,
    node: treeList({ density, items: CONTENTS }),
  })),
  {
    id: "tree-list-flat",
    width: WIDTH,
    node: treeList({
      header: "Files",
      items: [
        { id: "one", label: "One" },
        { id: "two", label: "Two", isSelected: true },
      ],
    }),
  },
  {
    id: "tree-list-selected",
    width: WIDTH,
    node: treeList({ items: kinds({ isSelected: true }) }),
  },
  {
    id: "tree-list-disabled",
    width: WIDTH,
    node: treeList({ items: kinds({ isDisabled: true }) }),
  },
  ...STATES.flatMap((pseudo) =>
    (
      [
        ["folder", "Toggle children"],
        ["pressable", "Pressable"],
        ["link", "Link"],
      ] as const
    ).flatMap(([kind, target]) => [
      {
        id: `tree-list-${kind}-${pseudo}`,
        width: WIDTH,
        node: treeList({ items: kinds() }),
        state: { pseudo, target },
      },
      {
        id: `tree-list-${kind}-selected-${pseudo}`,
        width: WIDTH,
        node: treeList({ items: kinds({ isSelected: true }) }),
        state: { pseudo, target },
      },
    ]),
  ),
  {
    id: "tree-list-plain-focus-visible",
    width: WIDTH,
    node: treeList({ items: kinds() }),
    state: { pseudo: "focus-visible", target: "Pressable", key: "ArrowDown" },
  },
];
