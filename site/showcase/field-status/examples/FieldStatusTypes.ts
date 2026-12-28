import { FieldStatus } from "astryx-effect/FieldStatus.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const FieldStatusTypes = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 2, width: 320, maxWidth: "100%" }).children(
    FieldStatus(h, {
      type: "error",
      variant: "detached",
      message: "Connect a payout account to publish",
    }),
    FieldStatus(h, {
      type: "warning",
      variant: "detached",
      message: "Payouts pause while the account is under review",
    }),
    FieldStatus(h, {
      type: "success",
      variant: "detached",
      message: "Payout account connected",
    }),
  );
