import type { Showcase } from "#site/showcase.ts";

import { CheckboxInputSelectAll } from "./examples/CheckboxInputSelectAll.ts";
import checkboxInputSelectAllCode from "./examples/CheckboxInputSelectAll.ts?raw";
import { CheckboxInputStates } from "./examples/CheckboxInputStates.ts";
import checkboxInputStatesCode from "./examples/CheckboxInputStates.ts?raw";
import { CheckboxInputTerms } from "./examples/CheckboxInputTerms.ts";
import checkboxInputTermsCode from "./examples/CheckboxInputTerms.ts?raw";

export const showcase: Showcase = {
  slug: "checkbox-input",
  name: "CheckboxInput",
  description:
    "A labelled checkbox that toggles one on/off value held in your model.",
  examples: [
    {
      id: "terms",
      title: "Controlled",
      description:
        "A click on the box or its label, or Space, toggles it; the model holds the value and the warning follows it.",
      code: checkboxInputTermsCode,
      render: (h) => CheckboxInputTerms(h, {}),
    },
    {
      id: "select-all",
      title: "Indeterminate",
      description:
        "A parent checkbox that shows a mix as indeterminate, and turns every option on or off.",
      code: checkboxInputSelectAllCode,
      render: (h) => CheckboxInputSelectAll(h, {}),
    },
    {
      id: "states",
      title: "Error, read-only and disabled",
      description:
        "An error while the checkbox is off and a success message once on, a read-only checkbox that keeps focus, and a disabled one with its reason as a title.",
      code: checkboxInputStatesCode,
      render: (h) => CheckboxInputStates(h, {}),
    },
  ],
};
