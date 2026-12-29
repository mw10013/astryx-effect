import {
  ListInput,
  type ListInputRenderContext,
  pixel,
  proportional,
} from "astryx-effect/ListInput.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MEALS = ["Any", "Vegetarian", "Vegan"];

const Guest = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
  meal: Schema.String,
});
type Guest = typeof Guest.Type;

const ListInputGuestsMessage = UiSchema.TaggedEnum({
  AddedGuest: {},
  RemovedGuest: { id: Schema.String },
  ReorderedGuests: { from: Schema.Number, to: Schema.Number },
  EditedGuest: {
    id: Schema.String,
    field: Schema.Literals(["name", "email", "meal"]),
    value: Schema.String,
  },
});

export const ListInputGuests = Html.component({
  name: "ListInputGuests",
  model: Schema.Struct({
    guests: Schema.Array(Guest),
    nextId: Schema.Number,
  }),
  message: ListInputGuestsMessage,
}).make({
  init: () => ({
    guests: [
      { id: "1", name: "Ada Lovelace", email: "ada@example.com", meal: "Any" },
      {
        id: "2",
        name: "Alan Turing",
        email: "alan.example.com",
        meal: "Vegan",
      },
      {
        id: "3",
        name: "Grace Hopper",
        email: "ada@example.com",
        meal: "Vegetarian",
      },
    ],
    nextId: 4,
  }),
  update: {
    AddedGuest: ($) =>
      $.evolve({
        guests: (guests) => [
          ...guests,
          { id: String($.model.nextId), name: "", email: "", meal: "Any" },
        ],
        nextId: (id) => id + 1,
      }),
    RemovedGuest: ($, { id }) =>
      $.evolve({
        guests: (guests) => guests.filter((guest) => guest.id !== id),
      }),
    ReorderedGuests: ($, { from, to }) => {
      const guests = [...$.model.guests];
      guests.splice(to, 0, ...guests.splice(from, 1));
      return $.evolve({ guests: () => guests });
    },
    EditedGuest: ($, { id, field, value }) =>
      $.evolve({
        guests: (guests) =>
          guests.map((guest) =>
            guest.id === id ? { ...guest, [field]: value } : guest,
          ),
      }),
  },
  view: (h, model) => {
    const edited =
      (id: string, field: "name" | "email" | "meal") =>
      ({ value }: { readonly value: string }) =>
        ListInputGuestsMessage.EditedGuest({ id, field, value });
    return VStack(h, { width: "100%" }).children(
      ListInput(h, {
        label: "Guests",
        description: "Everyone gets an invitation by email.",
        itemName: "guest",
        value: model.guests,
        getItemKey: ({ id }) => id,
        getItemStatus: ({ email }, index) => {
          const first = model.guests.findIndex(
            (guest) => guest.email === email,
          );
          return email !== "" && first < index
            ? {
                type: "warning",
                message: `Guest ${String(first + 1)} has the same email.`,
              }
            : undefined;
        },
        columns: [
          {
            key: "name",
            header: "Name",
            renderInput: ({
              item,
              key,
              label,
              isLabelHidden,
            }: ListInputRenderContext<Guest>) =>
              TextInput(h, {
                key,
                label,
                isLabelHidden,
                props: { value: item.name },
                onUpdate: edited(item.id, "name"),
              }),
          },
          {
            key: "email",
            header: "Email",
            width: proportional(2, { minWidth: 180 }),
            renderInput: ({ item, key, label, isLabelHidden }) =>
              TextInput(h, {
                key,
                label,
                isLabelHidden,
                type: "email",
                props: {
                  value: item.email,
                  invalid: item.email !== "" && !item.email.includes("@"),
                },
                error: "An email has an @",
                onUpdate: edited(item.id, "email"),
              }),
          },
          {
            key: "meal",
            header: "Meal",
            width: pixel(150),
            renderInput: ({ item, key, label, isLabelHidden }) =>
              Selector(h, {
                key,
                label,
                isLabelHidden,
                props: { items: MEALS, value: item.meal },
                onEmit: {
                  Picked: ({ value }) =>
                    edited(
                      item.id,
                      "meal",
                    )({
                      value: typeof value === "string" ? value : "Any",
                    }),
                },
              }),
          },
        ],
        props: { reorderable: true, invalid: model.guests.length === 0 },
        error: "Invite at least one guest",
        onEmit: {
          Added: () => ListInputGuestsMessage.AddedGuest(),
          Removed: ({ key }) =>
            ListInputGuestsMessage.RemovedGuest({ id: key }),
          Reordered: ({ from, to }) =>
            ListInputGuestsMessage.ReorderedGuests({ from, to }),
        },
      }),
    );
  },
});
