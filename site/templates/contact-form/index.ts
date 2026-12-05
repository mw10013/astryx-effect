import type { Template } from "#site/templates.ts";

import { ContactForm } from "./ContactForm.ts";
import code from "./ContactForm.ts?raw";

export const template: Template = {
  slug: "contact-form",
  name: "Form - Basic",
  description:
    "A lead-capture form with goal tokens, selectors, a radio list and a checkbox, whose required fields flag themselves on Submit.",
  code,
  render: (h) => ContactForm(h, {}),
};
