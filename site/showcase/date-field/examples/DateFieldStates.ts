import { DateField } from "astryx-effect/DateField.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import type * as Html from "effect/ui/html/Html";

const value = DateTime.makeUnsafe("1990-04-12");

export const DateFieldStates = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 240 }).children(
    DateField(h, {
      key: "small",
      label: "Small",
      size: "sm",
      props: { value },
    }),
    DateField(h, {
      key: "warning",
      label: "Passport expires",
      status: { type: "warning", message: "This passport has expired" },
      props: { value },
    }),
    DateField(h, {
      key: "error",
      label: "Large, required",
      size: "lg",
      isRequired: true,
      props: { value: null, invalid: true },
      error: "Enter a date",
    }),
    DateField(h, {
      key: "read-only",
      label: "Read-only",
      props: { value, readOnly: true },
    }),
    DateField(h, {
      key: "disabled",
      label: "Disabled",
      props: { value, disabled: true },
    }),
  );
