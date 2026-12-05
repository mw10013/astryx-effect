import type { Template } from "#site/templates.ts";

import { LoginPage } from "./LoginPage.ts";
import code from "./LoginPage.ts?raw";

export const template: Template = {
  slug: "login",
  name: "Login - Basic",
  description:
    "A centered sign-in card that checks both fields are filled and shows a loading button while it signs in.",
  code,
  render: (h) => LoginPage(h, {}),
};
