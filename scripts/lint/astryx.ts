/**
 * This repo's own lint rules, beside rigging's `conventions`.
 *
 * @module
 */

import { definePlugin, defineRule } from "vite-plus/lint/plugins";

const LOCALE_FIX =
  "Pass `LOCALE` from src/locale.ts: the host's locale differs between the server and the browser, so the two would render different text (#95).";

/** The methods that read the host's locale when no locale is passed, and the index of their locale argument. */
const LOCALE_METHODS: ReadonlyMap<string, number> = new Map([
  ["localeCompare", 1],
  ["toLocaleDateString", 0],
  ["toLocaleLowerCase", 0],
  ["toLocaleString", 0],
  ["toLocaleTimeString", 0],
  ["toLocaleUpperCase", 0],
]);

interface Node {
  readonly type: string;
}
interface Identifier extends Node {
  readonly name: string;
}
interface MemberExpression extends Node {
  readonly object: Node;
  readonly property: Node;
  readonly computed: boolean;
}
interface CallLike extends Node {
  readonly callee: Node;
  readonly arguments: readonly Node[];
}

const isIdentifier = (node: Node | undefined, name?: string) =>
  node?.type === "Identifier" &&
  (name === undefined || (node as Identifier).name === name);

const isLocale = (node: Node | undefined) => isIdentifier(node, "LOCALE");

const member = (node: Node) =>
  node.type === "MemberExpression" && !(node as MemberExpression).computed
    ? (node as MemberExpression)
    : undefined;

/**
 * A port formats and collates in `LOCALE`, never the host's locale (`undefined`)
 * or a locale of its own (`"en"`): `new Intl.Collator(LOCALE, …)`,
 * `a.localeCompare(b, LOCALE)`.
 */
const locale = defineRule({
  meta: {
    type: "problem",
    docs: { description: "Format and collate text in LOCALE." },
    messages: {
      intl: `\`new Intl.{{name}}\` takes \`LOCALE\` as its first argument. ${LOCALE_FIX}`,
      method: `\`{{name}}\` takes \`LOCALE\` as its locale argument. ${LOCALE_FIX}`,
    },
  },
  create: (context) => ({
    NewExpression: (node) => {
      const call = node as unknown as CallLike;
      const callee = member(call.callee);
      if (callee === undefined || !isIdentifier(callee.object, "Intl")) return;
      if (isLocale(call.arguments[0])) return;
      context.report({
        node,
        messageId: "intl",
        data: { name: (callee.property as Identifier).name },
      });
    },
    CallExpression: (node) => {
      const call = node as unknown as CallLike;
      const callee = member(call.callee);
      if (callee === undefined || !isIdentifier(callee.property)) return;
      const name = (callee.property as Identifier).name;
      const index = LOCALE_METHODS.get(name);
      if (index === undefined || isLocale(call.arguments[index])) return;
      context.report({ node, messageId: "method", data: { name } });
    },
  }),
});

interface Property extends Node {
  readonly key: Node;
  readonly value: Node;
}
interface ObjectExpression extends Node {
  readonly properties: readonly Node[];
}
interface Literal extends Node {
  readonly value: unknown;
}
interface TemplateLiteral extends Node {
  readonly quasis: readonly {
    readonly value: { readonly raw: string };
  }[];
}

/** The style properties that take a step of the spacing or the type scale. */
const SCALED =
  /^(?:(?:margin|padding|scrollMargin|scrollPadding)(?:$|[A-Z])|(?:gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing)$)/u;

/** A length other than zero, such as `8px` or `-0.5rem`, not in a name such as `--spacing-0-5`. */
const RAW_LENGTH =
  /(?<![\w.-])-?(?!0*\.?0+[a-z])\d*\.?\d+(?:px|rem|em|ch|lh)\b/u;

const rawLength = (node: Node): boolean => {
  switch (node.type) {
    case "Literal": {
      const { value } = node as Literal;
      return typeof value === "number"
        ? value !== 0
        : typeof value === "string" && RAW_LENGTH.test(value);
    }
    case "UnaryExpression": {
      return rawLength((node as Node & { readonly argument: Node }).argument);
    }
    case "TemplateLiteral": {
      return (node as TemplateLiteral).quasis.some(({ value }) =>
        RAW_LENGTH.test(value.raw),
      );
    }
    case "ObjectExpression": {
      return (node as ObjectExpression).properties.some(
        (property) =>
          property.type === "Property" &&
          rawLength((property as Property).value),
      );
    }
    default: {
      return false;
    }
  }
};

/** `stylex.create({…})`, or a builder's `.style({…})`. */
const isStyleCall = (node: unknown) => {
  const callee = member((node as CallLike).callee);
  return (
    callee !== undefined &&
    (isIdentifier(callee.property, "style") ||
      (isIdentifier(callee.property, "create") &&
        isIdentifier(callee.object, "stylex")))
  );
};

/**
 * A style takes its spacing and type sizes from Astryx's scales:
 * `spacingVars["--spacing-2"]`, not `8`.
 */
const scale = defineRule({
  meta: {
    type: "problem",
    docs: { description: "Take spacing and type sizes from Astryx's scales." },
    messages: {
      raw: "`{{name}}` takes a step of Astryx's scale, not a raw size: `spacingVars` for spacing, `typeScaleVars` for type, from @astryxdesign/core/theme/tokens.stylex. Better still, use the component's own prop (`gap`, `padding`, `type`).",
    },
  },
  create: (context) => {
    // A component's `padding: 2` is a step, so only a style's own calls count.
    let styleCalls = 0;
    return {
      CallExpression: (node) => {
        if (isStyleCall(node)) styleCalls += 1;
      },
      "CallExpression:exit": (node) => {
        if (isStyleCall(node)) styleCalls -= 1;
      },
      Property: (node) => {
        if (styleCalls === 0) return;
        const { key, value } = node as unknown as Property;
        if (!isIdentifier(key)) return;
        const { name } = key as Identifier;
        if (SCALED.test(name) && rawLength(value))
          context.report({ node, messageId: "raw", data: { name } });
      },
    };
  },
});

export default definePlugin({
  meta: { name: "astryx" },
  rules: { locale, scale },
});
