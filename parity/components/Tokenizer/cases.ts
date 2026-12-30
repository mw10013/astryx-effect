import { Search as SearchSvg } from "lucide-static";

import { svg } from "#astryx-effect/glyph.ts";
import type { InputGroupSize } from "#astryx-effect/InputGroup.ts";
import type {
  TokenizerOptions as PortTokenizerOptions,
  TokenizerOverflowBehavior,
  TokenizerSize,
} from "#astryx-effect/Tokenizer.ts";
import type { Case, ExpectedDiff, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack, W } from "#parity/shared/cases.ts";

const Search = svg(SearchSvg);

// Without `onEmit`, `key` and `inputGroup`, which each host wires on its
// own, and the StyleX styles.
type TokenizerProps = Omit<
  PortTokenizerOptions<never>,
  | "key"
  | "onEmit"
  | "inputGroup"
  | "containerXstyle"
  | "controlXstyle"
  | "renderToken"
  | "endContent"
> & {
  /** The labels of small ghost buttons, as `endContent`. */
  readonly endButtons?: readonly string[] | undefined;
  readonly hasBlueTokens?: boolean | undefined;
};

/** A tokenizer in an `InputGroup`, after a text addon. */
interface TokenizerInGroupProps {
  readonly label: string;
  readonly addon: string;
  readonly size?: InputGroupSize | undefined;
  readonly tokenizer: TokenizerProps;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Tokenizer: {
      readonly props: TokenizerProps;
      readonly children: readonly [];
    };
    readonly TokenizerInGroup: {
      readonly props: TokenizerInGroupProps;
      readonly children: readonly [];
    };
  }
}

type TokenizerCase = Partial<Omit<TokenizerProps, "props">> & {
  readonly props?: Partial<TokenizerProps["props"]> | undefined;
};
const TAGS = [
  { value: "sale", label: "Sale" },
  { value: "new", label: "New arrival" },
  { value: "gift", label: "Gift idea" },
  { value: "staff", label: "Staff pick" },
  { value: "seasonal", label: "Seasonal" },
  { value: "limited", label: "Limited edition" },
];
const PICKED = ["sale", "new"];
const tokenizerProps = ({
  props,
  ...look
}: TokenizerCase = {}): TokenizerProps => ({
  label: "Tags",
  ...look,
  props: {
    items: TAGS,
    value: PICKED,
    placeholder: "Add tags...",
    ...props,
  },
});
const tokenizer = (look: TokenizerCase = {}): Node => ({
  component: "Tokenizer",
  props: tokenizerProps(look),
  children: [],
});
const SIZES = ["sm", "md", "lg"] as const satisfies readonly TokenizerSize[];
const OVERFLOWS = [
  "unfocusedInline",
  "unfocusedLayer",
] as const satisfies readonly TokenizerOverflowBehavior[];
// Typing opens the list under the field.
const typed = (key: string) => ({
  pseudo: "focus-visible" as const,
  target: "Tags",
  opensPopover: true,
  key,
});

export const cases: readonly Case[] = [
  {
    id: "tokenizer-rendered-token",
    width: W,
    node: tokenizer({ hasBlueTokens: true }),
  },
  ...SIZES.map((size) => ({
    id: `tokenizer-empty-${size}`,
    width: W,
    node: tokenizer({ size, props: { value: [] } }),
  })),
  ...SIZES.map((size) => ({
    id: `tokenizer-tokens-${size}`,
    width: W,
    node: tokenizer({ size }),
  })),
  {
    // Tokens wrap onto a second row, short of the end lane.
    id: "tokenizer-wrap",
    width: W,
    node: tokenizer({
      hasClear: true,
      props: { value: TAGS.slice(0, 5).map(({ value }) => value) },
    }),
  },
  {
    id: "tokenizer-clear",
    width: W,
    node: tokenizer({ hasClear: true }),
  },
  {
    id: "tokenizer-end-content",
    width: W,
    node: tokenizer({ endButtons: ["Cc", "Bcc"], hasClear: true }),
  },
  {
    id: "tokenizer-end-content-empty",
    width: W,
    node: tokenizer({ endButtons: ["Cc", "Bcc"], props: { value: [] } }),
  },
  {
    id: "tokenizer-end-content-wrap",
    width: W,
    node: tokenizer({
      endButtons: ["Cc", "Bcc"],
      props: { value: TAGS.slice(0, 5).map(({ value }) => value) },
    }),
  },
  {
    id: "tokenizer-status-attached-error",
    width: W,
    node: tokenizer({ props: { invalid: true }, error: "The error message" }),
  },
  {
    id: "tokenizer-status-detached-warning",
    width: W,
    node: tokenizer({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
  },
  {
    id: "tokenizer-disabled",
    width: W,
    node: tokenizer({ hasClear: true, props: { disabled: true } }),
  },
  {
    id: "tokenizer-start-icon",
    width: W,
    node: tokenizer({ startIcon: Search }),
  },
  {
    id: "tokenizer-start-icon-empty",
    width: W,
    node: tokenizer({ startIcon: Search, props: { value: [] } }),
  },
  ...OVERFLOWS.flatMap((tokenOverflowBehavior) => {
    const overflowing = {
      tokenOverflowBehavior,
      props: { value: TAGS.map(({ value }) => value) },
    } as const;
    const id = `tokenizer-${tokenOverflowBehavior}`;
    const unfocusedLayer = (
      reason: string,
      differences: ExpectedDiff["differences"],
    ) =>
      tokenOverflowBehavior === "unfocusedLayer"
        ? { expectedDiff: { reason, differences } }
        : {};
    return [
      ...SIZES.map((size) => ({
        id: `${id}-${size}`,
        width: W,
        node: tokenizer({ ...overflowing, size }),
      })),
      {
        id: `${id}-icon`,
        width: W,
        node: tokenizer({ ...overflowing, startIcon: Search }),
        ...unfocusedLayer(
          "Astryx fits the tokens to the whole field, so the start icon pushes the count off its end; the port fits them to the room beside the icon, so one token fewer shows and the count says one more. Astryx's folded copy also leaves out the start icon's 5px inset, which its open field has; the port draws one field, with the inset.",
          [
            'text "Gift idea": words, "+4 more" in the port',
            'text "+3 more": only Astryx draws it',
            'token "Gift idea": only Astryx draws it',
            "drawing in icon path and more: place",
          ],
        ),
        ...(tokenOverflowBehavior === "unfocusedInline" && {
          expectedDiff: {
            reason:
              "Astryx fits the tokens to the whole field, so the start icon pushes the count off its end; the port fits them to the room beside the icon, so one token fewer shows and the count says one more. With the Mac's fonts both show the same tokens",
            differences: [
              'text "Gift idea": words, "+4 more" in the port',
              'text "+3 more": only Astryx draws it',
              'token "Gift idea": only Astryx draws it',
            ],
            on: "linux" as const,
          },
        }),
      },
      {
        id: `${id}-fits`,
        width: W,
        node: tokenizer({ tokenOverflowBehavior }),
      },
      {
        id: `${id}-disabled`,
        width: W,
        node: tokenizer({
          ...overflowing,
          props: { ...overflowing.props, disabled: true },
        }),
      },
      {
        id: `${id}-empty`,
        width: W,
        node: tokenizer({ tokenOverflowBehavior, props: { value: [] } }),
        ...unfocusedLayer(
          "The port keeps the placeholder text and the clear button while focus is outside; Astryx draws them only in the focused field's layer",
          ['text "Add tags...": only the port draws it'],
        ),
      },
      {
        id: `${id}-clear`,
        width: W,
        node: tokenizer({ ...overflowing, hasClear: true }),
        ...unfocusedLayer(
          "The port keeps the clear button while focus is outside; Astryx draws it only in the focused field's layer. The button takes room, so one token fewer shows and the count says one more.",
          [
            'text "Gift idea": words, "+4 more" in the port',
            'text "+3 more": only Astryx draws it',
            'token "Gift idea": only Astryx draws it',
            "drawing in icon path: only the port draws it",
          ],
        ),
      },
    ];
  }),
  ...SIZES.map((size) => ({
    // The matches are not picked: Astryx's list leaves out the picked ones.
    id: `tokenizer-open-${size}`,
    width: W,
    node: vstack({ padding: 10, hAlign: "start" }, tokenizer({ size })),
    state: typed("f"),
  })),
  {
    // A query nothing matches. The field has a whole width: the kit rounds
    // the list's width, which centers the text a fraction of a pixel apart.
    id: "tokenizer-open-empty",
    width: W,
    node: vstack({ padding: 10, hAlign: "start" }, tokenizer({ width: 280 })),
    state: typed("q"),
  },
  ...STATES.map((pseudo) => ({
    id: `tokenizer-${pseudo}`,
    width: W,
    node: ringRoom(tokenizer()),
    state: { pseudo, target: "Tags" },
  })),
  {
    id: "tokenizer-unfocusedInline-in-group",
    width: W,
    node: {
      component: "TokenizerInGroup",
      props: {
        label: "Filter",
        addon: "Tags",
        tokenizer: tokenizerProps({
          tokenOverflowBehavior: "unfocusedInline",
          props: { value: TAGS.map(({ value }) => value) },
        }),
      },
      children: [],
    },
  },
  {
    id: "tokenizer-in-group",
    width: W,
    node: {
      component: "TokenizerInGroup",
      props: {
        label: "Filter",
        addon: "Tags",
        tokenizer: tokenizerProps({ hasClear: true }),
      },
      children: [],
    },
  },
];
