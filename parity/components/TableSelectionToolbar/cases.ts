import type {
  SectionVariant,
  ToolbarDivider,
  ToolbarSize,
} from "#astryx-effect/Toolbar.ts";
import type { Case, Node } from "#parity/cases.ts";

interface TableSelectionToolbarProps {
  readonly selectedKeys: readonly string[];
  readonly actions?: readonly string[] | undefined;
  readonly selectionLabel?: string | undefined;
  readonly clearLabel?: string | undefined;
  readonly size?: ToolbarSize | undefined;
  readonly variant?: SectionVariant | undefined;
  readonly dividers?: readonly ToolbarDivider[] | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TableSelectionToolbar: {
      readonly props: TableSelectionToolbarProps;
      readonly children: readonly [];
    };
  }
}

const toolbar = (props: Partial<TableSelectionToolbarProps> = {}): Node => ({
  component: "TableSelectionToolbar",
  props: { selectedKeys: ["1", "2"], actions: ["Remove", "Export"], ...props },
  children: [],
});

export const cases: readonly Case[] = [
  { id: "table-selection-toolbar", width: 480, node: toolbar() },
  {
    id: "table-selection-toolbar-no-actions",
    width: 480,
    node: toolbar({ actions: undefined }),
  },
  {
    id: "table-selection-toolbar-labels",
    width: 480,
    node: toolbar({
      selectionLabel: "2 invoices",
      clearLabel: "Clear",
      size: "md",
      variant: "section",
      dividers: ["bottom"],
    }),
  },
  {
    id: "table-selection-toolbar-many",
    width: 480,
    node: toolbar({ selectedKeys: Array.from({ length: 1200 }, String) }),
  },
  { id: "table-selection-toolbar-narrow", width: 240, node: toolbar() },
];
