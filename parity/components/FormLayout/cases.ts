import type {
  FormLayoutDirection,
  FormLayoutProps as PortFormLayoutProps,
} from "#astryx-effect/FormLayout.ts";
import type { Case, Child, Node, NodeOf } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type FormLayoutProps = Omit<PortFormLayoutProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly FormLayout: {
      readonly props: FormLayoutProps;
      readonly children: readonly Child[];
    };
  }
}

const formLayout = (props: FormLayoutProps, ...children: Child[]): Node => ({
  component: "FormLayout",
  props,
  children,
});

const textInput = (
  label: string,
  value: string,
  look: Partial<Omit<NodeOf<"TextInput">["props"], "props">> = {},
  props: Partial<NodeOf<"TextInput">["props"]["props"]> = {},
): Node => ({
  component: "TextInput",
  props: { label, ...look, props: { value, ...props } },
  children: [],
});

const category = (
  look: Partial<Omit<NodeOf<"Selector">["props"], "props">> = {},
): Node => ({
  component: "Selector",
  props: {
    label: "Category",
    ...look,
    props: {
      items: [
        { value: "tops", label: "Tops" },
        { value: "outerwear", label: "Outerwear" },
      ],
      value: "outerwear",
    },
  },
  children: [],
});

const tracksStock = (look: { readonly isOptional?: boolean }): Node => ({
  component: "Switch",
  props: { label: "Track stock", ...look, props: { checked: true } },
  children: [],
});

const fields = () => [
  textInput("Name", "Waxed jacket"),
  textInput("SKU", "WJ-0142"),
  category(),
];

const DIRECTIONS = [
  "vertical",
  "horizontal",
  "horizontal-labels",
] as const satisfies readonly FormLayoutDirection[];

export const cases: readonly Case[] = [
  ...DIRECTIONS.map((direction) => ({
    id: `form-layout-direction-${direction}`,
    width: 480,
    node: formLayout({ direction }, ...fields()),
  })),
  {
    // The layout's own default.
    id: "form-layout-default",
    width: W,
    node: formLayout({}, ...fields()),
  },
  {
    // The description joins the control in the second column.
    id: "form-layout-horizontal-labels-description",
    width: 480,
    node: formLayout(
      { direction: "horizontal-labels" },
      textInput("Name", "Waxed jacket", {
        description: "As it appears on the tag",
      }),
      textInput("SKU", "WJ-0142", { isRequired: true }),
    ),
  },
  {
    // Each message box stays in its control's cell.
    id: "form-layout-horizontal-labels-status",
    width: 480,
    node: formLayout(
      { direction: "horizontal-labels" },
      textInput("Name", "", {}, { invalid: true }),
      textInput("SKU", "WJ-0142", {
        status: { type: "warning", message: "Used by another item" },
        statusVariant: "detached",
      }),
      category({ description: "Where it shelves" }),
    ),
  },
  {
    // A hidden label leaves the first column empty.
    id: "form-layout-horizontal-labels-label-hidden",
    width: 480,
    node: formLayout(
      { direction: "horizontal-labels" },
      textInput("Name", "Waxed jacket"),
      textInput("Notes", "Lined", {
        isLabelHidden: true,
        description: "Hidden too",
      }),
    ),
  },
  {
    // At 480px and below the labels stack over their controls.
    id: "form-layout-horizontal-labels-collapsed",
    width: 360,
    viewport: 480,
    node: formLayout(
      { direction: "horizontal-labels" },
      textInput("Name", "Waxed jacket", {
        description: "As it appears on the tag",
      }),
      category(),
    ),
  },
  {
    // In a form of optional fields only the required one is marked; an
    // optional field restates the default and draws no marker.
    id: "form-layout-default-optionality-optional",
    width: 480,
    node: formLayout(
      { defaultOptionality: "optional" },
      textInput("Name", "Waxed jacket", { isRequired: true }),
      textInput("SKU", "WJ-0142", { isOptional: true }),
      category(),
      tracksStock({ isOptional: true }),
    ),
  },
  {
    // In a form of required fields only the optional one is marked.
    id: "form-layout-default-optionality-required",
    width: 480,
    node: formLayout(
      { defaultOptionality: "required" },
      textInput("Name", "Waxed jacket", { isRequired: true }),
      textInput("Notes", "", { isOptional: true }),
      category(),
      tracksStock({ isOptional: true }),
    ),
  },
  {
    // A horizontal row of paired fields inside a vertical form.
    id: "form-layout-nested",
    width: 480,
    node: formLayout(
      {},
      textInput("Name", "Waxed jacket"),
      formLayout(
        { direction: "horizontal" },
        textInput("SKU", "WJ-0142"),
        textInput("Quantity", "12"),
        category(),
      ),
      textInput("Location", "Shelf B4", { description: "Aisle and shelf" }),
    ),
  },
];
