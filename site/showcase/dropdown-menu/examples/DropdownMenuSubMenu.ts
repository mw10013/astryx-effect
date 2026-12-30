import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FOLDERS = [
  { value: "inbox", label: "Inbox" },
  { value: "projects", label: "Projects" },
  { value: "archive", label: "Archive" },
];

const DropdownMenuSubMenuMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  RequestedFolders: { open: Schema.Boolean },
  ToggledSheet: {},
  Picked: { value: Schema.String },
});

export const DropdownMenuSubMenu = Html.component({
  name: "DropdownMenuSubMenu",
  model: Schema.Struct({
    open: Schema.Boolean,
    isFoldersOpen: Schema.Boolean,
    forcedSheet: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
  }),
  message: DropdownMenuSubMenuMessage,
}).make({
  init: () => ({
    open: false,
    isFoldersOpen: false,
    forcedSheet: false,
    picked: null,
  }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open }),
    RequestedFolders: ($, { open }) => $.evolve({ isFoldersOpen: open }),
    ToggledSheet: ($) =>
      $.evolve({
        open: false,
        isFoldersOpen: false,
        forcedSheet: !$.model.forcedSheet,
      }),
    Picked: ($, { value }) => $.evolve({ picked: value }),
  },
  view: (h, model) => {
    const events = {
      Picked: ({ value }: { readonly value: string }) =>
        DropdownMenuSubMenuMessage.Picked({ value }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    };
    return HStack(h, { gap: 3, vAlign: "center" }).children(
      Button(h, {
        label: model.forcedSheet ? "Use adaptive submenu" : "Use submenu sheet",
        variant: "secondary",
        onPress: DropdownMenuSubMenuMessage.ToggledSheet(),
      }),
      DropdownMenu(h, {
        presentation: model.forcedSheet ? "popover" : "auto",
        props: {
          open: model.open,
          items: [
            { value: "rename", label: "Rename" },
            { value: "move", label: "Move to" },
          ],
        },
        onEmit: {
          ...events,
          RequestedOpen: () =>
            DropdownMenuSubMenuMessage.RequestedMenu({ open: true }),
          RequestedClose: () =>
            DropdownMenuSubMenuMessage.RequestedMenu({ open: false }),
        },
        items: [
          { value: "rename" },
          {
            type: "submenu",
            value: "move",
            presentation: model.forcedSheet ? "sheet" : undefined,
            props: { open: model.isFoldersOpen, items: FOLDERS },
            onEmit: {
              ...events,
              RequestedOpen: () =>
                DropdownMenuSubMenuMessage.RequestedFolders({ open: true }),
              RequestedClose: () =>
                DropdownMenuSubMenuMessage.RequestedFolders({ open: false }),
            },
          },
        ],
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: "Actions",
            element: trigger({ element: h.button }),
          }),
      }),
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(`Picked ${model.picked}`),
    );
  },
});
