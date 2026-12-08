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

export default definePlugin({
  meta: { name: "astryx" },
  rules: { locale },
});
