import type { Template } from "#site/templates.ts";

import { LoginSplit } from "./LoginSplit.ts";
import code from "./LoginSplit.ts?raw";

export const template: Template = {
  slug: "login-split",
  name: "Login, split",
  description:
    "A sign-in form beside a cover picture in one card, which stacks to one column, picture first, when the card narrows.",
  code,
  render: (h) => LoginSplit(h, {}),
};
