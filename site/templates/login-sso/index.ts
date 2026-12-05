import type { Template } from "#site/templates.ts";

import { LoginSso } from "./LoginSso.ts";
import code from "./LoginSso.ts?raw";

export const template: Template = {
  slug: "login-sso",
  name: "Login with SSO",
  description:
    "An email-first sign-in that sends a known work domain to its SSO provider and any other address to a password.",
  code,
  render: (h) => LoginSso(h, {}),
};
