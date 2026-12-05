import { Switch } from "astryx-effect/Switch.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Setting = Schema.Literals(["notifications", "digest"]);

const SwitchSettingsMessage = UiSchema.TaggedEnum({
  Toggled: { setting: Setting, checked: Schema.Boolean },
});

export const SwitchSettings = Html.component({
  name: "SwitchSettings",
  model: Schema.Struct({
    notifications: Schema.Boolean,
    digest: Schema.Boolean,
  }),
  message: SwitchSettingsMessage,
}).make({
  init: () => ({ notifications: true, digest: false }),
  update: ($, { setting, checked }) => ({ ...$.model, [setting]: checked }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      Switch(h, {
        key: "notifications",
        label: "Notifications",
        description: "Email me when someone replies",
        props: { checked: model.notifications, name: "notifications" },
        onToggle: ({ checked }) =>
          SwitchSettingsMessage.Toggled({ setting: "notifications", checked }),
      }),
      Switch(h, {
        key: "digest",
        label: "Weekly digest",
        description: model.notifications
          ? "A summary every Monday"
          : "Turn on notifications first",
        props: { checked: model.digest, disabled: !model.notifications },
        onToggle: ({ checked }) =>
          SwitchSettingsMessage.Toggled({ setting: "digest", checked }),
      }),
    ),
});
