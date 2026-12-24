import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import {
  showToast,
  ToastProvider,
  ToastViewport,
} from "#astryx-effect/Toast.ts";
import type { DrawField } from "#behavior/effect.ts";

import { BODY } from "./subject.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {} });
const SaveButton = Html.component({
  name: "SaveButton",
  model: Schema.Struct({ count: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ count: 0 }),
  update: ($) =>
    $.evolve({ count: $.model.count + 1 }).send(
      ToastProvider,
      showToast({ body: BODY, uniqueID: "draft" }),
    ),
  view: (h) => Button(h, { label: "Save draft", onPress: Message.Pressed() }),
});

export const draw: DrawField = (h) =>
  ToastViewport(h, {
    position: "bottomEnd",
    view: () => SaveButton(h, { props: {} }),
  });
