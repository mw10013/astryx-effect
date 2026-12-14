import {
  FormLayout,
  type FormLayoutDefaults,
} from "#astryx-effect/FormLayout.ts";
import type { Child } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

// Hands each field the layout, as a caller's fields callback does. A nested
// layout hands its own fields theirs.
const withLayout = (child: Child, layout: FormLayoutDefaults) =>
  typeof child === "string" || child.component === "FormLayout"
    ? child
    : ({ ...child, props: { ...child.props, formLayout: layout } } as Child);

export const renderers: Renderers = {
  FormLayout: (h, node, render) =>
    FormLayout(h, node.props, (layout) =>
      node.children.map((child) => render(withLayout(child, layout))),
    ),
};
