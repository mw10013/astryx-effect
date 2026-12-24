import { Search as SearchSvg } from "lucide-static";

import { svg } from "#astryx-effect/glyph.ts";
import type { InputGroupSize } from "#astryx-effect/InputGroup.ts";
import type {
  TokenizerOptions as PortTokenizerOptions,
  TokenizerSize,
} from "#astryx-effect/Tokenizer.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  ringRoom,
  STATES,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  vstack,
  W,
} from "#parity/shared/cases.ts";

const Search = svg(SearchSvg);

// Without `onEmit`, `key` and `inputGroup`, which each host wires on its
// own, and the StyleX styles.
type TokenizerProps = Omit<
  PortTokenizerOptions<never>,
  "key" | "onEmit" | "inputGroup" | "containerXstyle" | "controlXstyle"
>;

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
// Typing opens the list under the field.
const typed = (key: string) => ({
  pseudo: "focus-visible" as const,
  target: "Tags",
  opensPopover: true,
  key,
});

export const cases: readonly Case[] = [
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
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `tokenizer-status-${statusVariant}-${type}`,
      width: W,
      node: tokenizer({
        ...(type === "error"
          ? { props: { invalid: true }, error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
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
  {
    id: "tokenizer-description",
    width: W,
    node: tokenizer({ description: "Tags help buyers find the item" }),
  },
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
