import { OTPField } from "astryx-effect/OTPField.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Redacted from "effect/Redacted";
import type * as Html from "effect/ui/html/Html";

const value = Redacted.make("4821");

export const OTPFieldStates = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4 }).children(
    OTPField(h, {
      key: "expiring",
      label: "Expiring",
      status: { type: "warning", message: "This code expires in a minute" },
      props: { value, length: 4, readOnly: true },
    }),
    OTPField(h, {
      key: "read-only",
      label: "Read-only",
      props: { value, length: 4, readOnly: true },
    }),
    OTPField(h, {
      key: "disabled",
      label: "Disabled",
      isRequired: true,
      props: { value, length: 4, disabled: true },
    }),
  );
