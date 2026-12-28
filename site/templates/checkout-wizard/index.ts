import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { CheckoutWizard } from "./CheckoutWizard.ts";
import code from "./CheckoutWizard.ts?raw";

export const template: Template = {
  slug: "checkout-wizard",
  name: "Checkout Wizard",
  description:
    "Multi-step checkout, cart, order, and payment wizard with a running summary that recalculates as answers change. It checks each step on the way forward, puts the summary first on narrow screens, and completes locally without sending payment.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => CheckoutWizard(h, {}) }),
};
