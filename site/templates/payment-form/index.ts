import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { PaymentForm } from "./PaymentForm.ts";
import code from "./PaymentForm.ts?raw";

export const template: Template = {
  slug: "payment-form",
  name: "Checkout Form",
  description:
    "Long sectioned form running beside a summary that stays visible while the fields scroll and recalculates as they change. Sections run contact, address, delivery choice, then card details, and Place Order flags what is missing.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => PaymentForm(h, {}) }),
};
