import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { DropdownMenu } from "#astryx-effect/DropdownMenu.ts";
import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import { Popover } from "#astryx-effect/Popover.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { Switch } from "#astryx-effect/Switch.ts";
import { Tokenizer } from "#astryx-effect/Tokenizer.ts";
import { VStack } from "#astryx-effect/VStack.ts";
import { mount } from "#test/mount.ts";

const Message = UiSchema.TaggedEnum({
  Popover: { open: Schema.Boolean },
  Menu: { open: Schema.Boolean },
  Submenu: { open: Schema.Boolean },
  Queried: { query: Schema.String },
  Checked: { checked: Schema.Boolean },
  Picked: { value: Schema.NullOr(Schema.String) },
  Choices: { values: Schema.Array(Schema.String) },
  Tokens: { values: Schema.Array(Schema.String) },
});

const items = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];
const Page = Html.component({
  name: "TouchPresentation",
  model: Schema.Struct({
    popover: Schema.Boolean,
    menu: Schema.Boolean,
    submenu: Schema.Boolean,
    query: Schema.String,
    checked: Schema.Boolean,
    value: Schema.NullOr(Schema.String),
    choices: Schema.Array(Schema.String),
    tokens: Schema.Array(Schema.String),
  }),
  message: Message,
}).make({
  init: () => ({
    popover: false,
    menu: false,
    submenu: false,
    value: "apple",
    choices: ["apple"],
    tokens: ["apple"],
    query: "",
    checked: false,
  }),
  update: {
    Popover: ($, { open }) => $.evolve({ popover: open }),
    Menu: ($, { open }) =>
      $.evolve({ menu: open, submenu: open && $.model.submenu }),
    Submenu: ($, { open }) => $.evolve({ submenu: open }),
    Queried: ($, { query }) => $.evolve({ query }),
    Checked: ($, { checked }) => $.evolve({ checked }),
    Picked: ($, { value }) => $.evolve({ value }),
    Choices: ($, { values }) => $.evolve({ choices: values }),
    Tokens: ($, { values }) => $.evolve({ tokens: values }),
  },
  view: (h, model) =>
    h.main.children(
      ...(location.search === "?switch"
        ? ["Sound", "Quiet", "Locked", "Saving"]
        : []
      ).map((label) =>
        Switch(h, {
          label,
          key: label,
          size: "sm",
          isLoading: label === "Saving",
          props: {
            checked: model.checked,
            disabled: label === "Quiet",
            readOnly: label === "Locked",
          },
          onToggle: Message.Checked,
        }),
      ),
      location.search === "?switch-pair" &&
        VStack(h, { gap: 2 }).children(
          ["First", "Second"].map((label) =>
            Switch(h, {
              label,
              key: label,
              size: "sm",
              props: { checked: model.choices.includes(label) },
              onToggle: ({ checked }) =>
                Message.Choices({
                  values: checked
                    ? [...model.choices, label]
                    : model.choices.filter((choice) => choice !== label),
                }),
            }),
          ),
        ),
      Popover(h, {
        key: "info",
        presentation: "auto",
        label: "Shipping",
        props: { open: model.popover },
        view: ({ trigger }) =>
          trigger({ element: h.button }).children("Shipping"),
        content: ({ close }) => close(h.button).children("Done"),
        onEmit: (event) =>
          event._tag === "Settled"
            ? undefined
            : Message.Popover({ open: event._tag === "RequestedOpen" }),
      }),
      DropdownMenu(h, {
        key: "actions",
        presentation: location.search.startsWith("?submenu-sheet")
          ? "popover"
          : "auto",
        button: { label: "Actions" },
        filterField:
          location.search === "?submenu-sheet"
            ? undefined
            : { label: "Filter actions", query: model.query },
        footerItems: [{ value: "help", href: "#help" }],
        props: {
          open: model.menu,
          items: [
            { value: "export", label: "Export" },
            { value: "print", label: "Print" },
            { value: "draft", label: "Include draft", checked: model.checked },
            { value: "pdf", label: "PDF", checked: true },
            { value: "help", label: "Help" },
          ],
        },
        items: [
          {
            type: "submenu",
            presentation: location.search.startsWith("?submenu-sheet")
              ? "sheet"
              : undefined,
            value: "export",
            label: "Export",
            props: {
              open: model.submenu,
              closeParentOnEsc:
                location.search === "?submenu-sheet-close-parent",
              items: [{ value: "csv", label: "CSV" }],
            },
            onEmit: (event) =>
              event._tag === "RequestedOpen" || event._tag === "RequestedClose"
                ? Message.Submenu({ open: event._tag === "RequestedOpen" })
                : undefined,
          },
          { value: "print" },
          { type: "checkbox", value: "draft" },
          {
            type: "radio-group",
            label: "Output format",
            items: [{ value: "pdf" }],
          },
        ],
        onEmit: {
          RequestedOpen: () => Message.Menu({ open: true }),
          RequestedClose: () => Message.Menu({ open: false }),
          RequestedQuery: ({ query }) => Message.Queried({ query }),
          Picked: ({ value, checked }) =>
            value === "draft"
              ? Message.Checked({ checked: checked === true })
              : undefined,
          Highlighted: () => undefined,
          Settled: () => undefined,
        },
      }),
      h.form.attr("id", "fruit-form").children(
        ...["Fruit", "Search fruit", "Native fruit"].map((label) =>
          Selector(h, {
            key: label,
            label,
            presentation: "auto",
            nativePicker: label === "Native fruit" ? "touch" : undefined,
            hasSearch: label === "Search fruit",
            hasClear: label === "Fruit",
            props: { items, value: model.value, name: label },
            onEmit: (event) =>
              event._tag === "Picked" &&
              (event.value === null || typeof event.value === "string")
                ? Message.Picked({ value: event.value })
                : undefined,
          }),
        ),
      ),
      MultiSelector(h, {
        key: "choices",
        label: "Choices",
        presentation: "auto",
        options: items,
        hasSearch: location.search === "?search-choices",
        props: { value: model.choices, form: "fruit-form", name: "choices" },
        onEmit: {
          Picked: ({ value }) =>
            Message.Choices({ values: [value ?? []].flat() }),
        },
      }),
      Tokenizer(h, {
        key: "tokens",
        label: "Tokens",
        presentation: "auto",
        props: {
          value: model.tokens,
          items,
          placeholder: "Add fruit",
          form: "fruit-form",
          name: "tokens",
        },
        onEmit: {
          Picked: ({ value }) =>
            Message.Tokens({ values: [value ?? []].flat() }),
        },
      }),
      Selector(h, {
        key: "required",
        label: "Required fruit",
        presentation: "sheet",
        props: {
          items,
          value: null,
          required: true,
          form: "fruit-form",
          name: "required",
        },
      }),
      Selector(h, {
        key: "opened",
        label: "Initially open",
        presentation: "auto",
        isDefaultOpen: location.search === "?default-open",
        props: { items, value: null },
      }),
    ),
});
mount(Page);
