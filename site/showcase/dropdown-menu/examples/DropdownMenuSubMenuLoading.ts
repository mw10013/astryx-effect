import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = ["Ada Park", "Ben Ortiz", "Chloe Meyer", "Dev Rao"];

const DropdownMenuSubMenuLoadingMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  RequestedPeople: { open: Schema.Boolean },
  LoadedPeople: { people: Schema.Array(Schema.String) },
  ChangedQuery: { query: Schema.String },
  Picked: { value: Schema.String },
});

const LoadPeople = Command.make(
  "DropdownMenuSubMenuLoading.LoadPeople",
  { args: {}, mode: "switch" },
  () =>
    Effect.as(
      Effect.sleep("1500 millis"),
      DropdownMenuSubMenuLoadingMessage.LoadedPeople({ people: PEOPLE }),
    ),
);

export const DropdownMenuSubMenuLoading = Html.component({
  name: "DropdownMenuSubMenuLoading",
  model: Schema.Struct({
    open: Schema.Boolean,
    isPeopleOpen: Schema.Boolean,
    people: Schema.NullOr(Schema.Array(Schema.String)),
    query: Schema.String,
    picked: Schema.NullOr(Schema.String),
  }),
  message: DropdownMenuSubMenuLoadingMessage,
}).make({
  init: () => ({
    open: false,
    isPeopleOpen: false,
    people: null,
    query: "",
    picked: null,
  }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open }),
    RequestedPeople: ($, { open }) => {
      const next = $.evolve({ isPeopleOpen: open, query: "" });
      return open && $.model.people === null
        ? next.run(LoadPeople.make({}))
        : next;
    },
    LoadedPeople: ($, { people }) => $.evolve({ people }),
    ChangedQuery: ($, { query }) => $.evolve({ query }),
    Picked: ($, { value }) => $.evolve({ picked: value }),
  },
  view: (h, model) => {
    const events = {
      Picked: ({ value }: { readonly value: string }) =>
        DropdownMenuSubMenuLoadingMessage.Picked({ value }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    };
    const people = (model.people ?? []).filter((name) =>
      name.toLowerCase().includes(model.query.trim().toLowerCase()),
    );
    return HStack(h, { gap: 3, vAlign: "center" }).children(
      DropdownMenu(h, {
        props: {
          open: model.open,
          items: [
            { value: "Copy link", label: "Copy link" },
            { value: "assign", label: "Assign to" },
          ],
        },
        onEmit: {
          ...events,
          RequestedOpen: () =>
            DropdownMenuSubMenuLoadingMessage.RequestedMenu({ open: true }),
          RequestedClose: () =>
            DropdownMenuSubMenuLoadingMessage.RequestedMenu({ open: false }),
        },
        items: [
          { value: "Copy link" },
          {
            type: "submenu",
            value: "assign",
            hasSpinner: model.isPeopleOpen && model.people === null,
            menuWidth: 220,
            header: TextInput(h, {
              label: "Find a person",
              isLabelHidden: true,
              placeholder: "Find a person",
              size: "sm",
              props: { value: model.query },
              onUpdate: ({ value }) =>
                DropdownMenuSubMenuLoadingMessage.ChangedQuery({
                  query: value,
                }),
            }),
            props: {
              open: model.isPeopleOpen,
              items: people.map((name) => ({ value: name, label: name })),
            },
            items:
              model.people === null
                ? [
                    {
                      type: "content",
                      content: VStack(h, {
                        paddingInline: 2,
                        paddingBlock: 1,
                      }).children(
                        Text(h, { type: "supporting" }).children(
                          "Loading people",
                        ),
                      ),
                    },
                  ]
                : undefined,
            onEmit: {
              ...events,
              RequestedOpen: () =>
                DropdownMenuSubMenuLoadingMessage.RequestedPeople({
                  open: true,
                }),
              RequestedClose: () =>
                DropdownMenuSubMenuLoadingMessage.RequestedPeople({
                  open: false,
                }),
            },
          },
        ],
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: "Issue",
            element: trigger({ element: h.button }),
          }),
      }),
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(`Picked ${model.picked}`),
    );
  },
});
