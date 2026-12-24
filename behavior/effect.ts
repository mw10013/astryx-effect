import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as BrowserHost from "effect/ui/html/BrowserHost";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Dialog } from "#astryx-effect/Dialog.ts";
import { registerIcons } from "#astryx-effect/icons.ts";
import { neutralIcons } from "#astryx-effect/neutralIcons.ts";

import {
  DIALOG_TEXT,
  fieldSetting,
  type FieldSetting,
  type Held,
  installProbe,
  LOCKS,
  readSetting,
  startValue,
} from "./page.ts";
import type { Subject, Value } from "./trace.ts";

export interface Field<M> extends FieldSetting {
  /** The app stores a new value, and an option the user created with it. */
  readonly changed: (value: Value, created?: string) => M;
  /** The app opens or closes the subject's layer. */
  readonly toggled: (isOpen: boolean) => M;
  /** The app does what a press asks for: `what` is the part, or a row's name. */
  readonly did: (what: string) => M;
}
export type DrawField = <M>(h: Html.H<M>, field: Field<M>) => View.Content<M>;

registerIcons(neutralIcons);

const setting = readSetting();
const subjects = import.meta.glob<{ readonly subject: Subject }>(
  "./subjects/*/subject.ts",
);
const draws = import.meta.glob<{ readonly draw: DrawField }>(
  "./subjects/*/effect.ts",
);
const folder = `./subjects/${setting.subject}`;
const subject = (await subjects[`${folder}/subject.ts`]?.())?.subject;
const draw = (await draws[`${folder}/effect.ts`]?.())?.draw;
if (subject === undefined || draw === undefined) {
  throw new Error(`no subject ${setting.subject}`);
}

const StoredValue = Schema.Union([
  Schema.Null,
  Schema.String,
  Schema.Array(Schema.String),
]);
let held: Held = { value: startValue(subject, setting), did: [] };

const PageMessage = UiSchema.TaggedEnum({
  Changed: { value: StoredValue, created: Schema.NullOr(Schema.String) },
  Decorated: { decoration: Schema.String },
  Locked: { to: Schema.Literals(LOCKS) },
  Toggled: { isOpen: Schema.Boolean },
  Did: { what: Schema.String },
  OpenedDialog: {},
  ClosedDialog: {},
});

const Page = Html.component({
  name: "BehaviorPage",
  model: Schema.Struct({
    value: StoredValue,
    created: Schema.Array(Schema.String),
    decorations: Schema.Array(Schema.String),
    lock: Schema.NullOr(Schema.Literals(LOCKS)),
    isOpen: Schema.Boolean,
    did: Schema.Array(Schema.String),
    isDialogOpen: Schema.Boolean,
  }),
  message: PageMessage,
}).make({
  init: () => ({
    ...held,
    created: [],
    decorations: [],
    lock: null,
    isOpen: false,
    isDialogOpen: false,
  }),
  update: {
    Changed: ($, { value, created }) =>
      $.evolve({
        value: () => value,
        created: (all) =>
          created === null || all.includes(created) ? all : [...all, created],
      }),
    Decorated: ($, { decoration }) =>
      $.evolve({
        decorations: (all) =>
          all.includes(decoration)
            ? all.filter((one) => one !== decoration)
            : [...all, decoration],
      }),
    Locked: ($, { to }) => $.evolve({ lock: () => to }),
    Toggled: ($, { isOpen }) => $.evolve({ isOpen }),
    Did: ($, { what }) => $.evolve({ did: (all) => [...all, what] }),
    OpenedDialog: ($) => $.evolve({ isDialogOpen: true }),
    ClosedDialog: ($) => $.evolve({ isDialogOpen: false }),
  },
  view: (h, model) => {
    held = model;
    const field = () => [
      h.input.attr("type", "text").attr("aria-label", "Before"),
      draw(h, {
        ...fieldSetting(
          { ...setting, state: model.lock ?? setting.state },
          model,
        ),
        changed: (value, created) =>
          PageMessage.Changed({ value, created: created ?? null }),
        toggled: (isOpen) => PageMessage.Toggled({ isOpen }),
        did: (what) => PageMessage.Did({ what }),
      }),
      h.input.attr("type", "text").attr("aria-label", "Note"),
    ];
    const decorators = () =>
      h.div.attr("hidden", "").children(
        ...subject.decorations.map((decoration) =>
          h.button
            .attr("type", "button")
            .attr("data-behavior-change", decoration)
            .on("click", () => PageMessage.Decorated({ decoration })),
        ),
        ...LOCKS.map((to) =>
          h.button
            .attr("type", "button")
            .attr("data-behavior-change", to)
            .on("click", () => PageMessage.Locked({ to })),
        ),
      );
    const form = () =>
      h.form
        .attr("class", "unmoving-uncovered-row")
        .children(...field(), h.button.attr("type", "submit").children("Send"));
    switch (setting.place) {
      case "form": {
        return h.div.children(form(), decorators());
      }
      case "dialog": {
        return h.div.children(
          h.button
            .attr("type", "button")
            .on("click", () => PageMessage.OpenedDialog())
            .children("Open dialog"),
          decorators(),
          Dialog(
            h,
            {
              props: { open: model.isDialogOpen },
              onEmit: {
                RequestedOpen: () => PageMessage.OpenedDialog(),
                RequestedClose: () => PageMessage.ClosedDialog(),
                Settled: () => undefined,
              },
            },
            (dialog) =>
              h.div.children(
                dialog.title(h.h2).children("Booking"),
                h.p.attr("data-behavior-text", "frame").children(DIALOG_TEXT),
                form(),
              ),
          ),
        );
      }
    }
  },
});

installProbe(subject, () => held);
const box = document.querySelector("#mounted");
if (box === null) throw new Error("the page has no #mounted");
BrowserHost.mount(Page, {}, box, { head: false, key: "behavior" }).pipe(
  Layer.launch,
  Effect.runFork,
);
