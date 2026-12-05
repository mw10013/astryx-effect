import type { Template } from "#site/templates.ts";

import { FormTwoColumn } from "./FormTwoColumn.ts";
import code from "./FormTwoColumn.ts?raw";

export const template: Template = {
  slug: "form-two-column",
  name: "Form, two columns",
  description:
    "A marketing contact page: a headline and picture beside a form card, over a strip of contact addresses.",
  code,
  render: (h) => FormTwoColumn(h, {}),
};
