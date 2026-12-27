import { Collapsible } from "astryx-effect/Collapsible.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const CollapsibleDisabled = <M>(h: Html.H<M>) =>
  VStack(h, { width: 360 }).children(
    Collapsible(h, {
      props: { open: false, disabled: true },
      trigger: "Billing (admins only)",
      children: "Invoices and payment methods.",
    }),
  );
