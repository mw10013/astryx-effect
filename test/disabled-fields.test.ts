import { assert, describe, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import type * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as Fieldset from "effect/ui/kit/Fieldset";
import * as TimeField from "effect/ui/kit/TimeField";
import * as Locator from "effect/ui/testing/Locator";
import * as TestHost from "effect/ui/testing/TestHost";
import type * as View from "effect/ui/View";

import { Autocomplete } from "#astryx-effect/Autocomplete.ts";
import { CheckboxInput } from "#astryx-effect/CheckboxInput.ts";
import { CheckboxList } from "#astryx-effect/CheckboxList.ts";
import { DateField } from "#astryx-effect/DateField.ts";
import { DateInput } from "#astryx-effect/DateInput.ts";
import { DateRangeInput } from "#astryx-effect/DateRangeInput.ts";
import { DateTimeInput } from "#astryx-effect/DateTimeInput.ts";
import { FileInput } from "#astryx-effect/FileInput.ts";
import { InputGroup } from "#astryx-effect/InputGroup.ts";
import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import { NumberInput } from "#astryx-effect/NumberInput.ts";
import { OTPField } from "#astryx-effect/OTPField.ts";
import { RadioList } from "#astryx-effect/RadioList.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { Slider } from "#astryx-effect/Slider.ts";
import { Switch } from "#astryx-effect/Switch.ts";
import { TextArea } from "#astryx-effect/TextArea.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";
import { TimeInput } from "#astryx-effect/TimeInput.ts";
import { Tokenizer } from "#astryx-effect/Tokenizer.ts";
import { Typeahead } from "#astryx-effect/Typeahead.ts";

import { viewHost } from "./view.ts";

const today = DateTime.makeUnsafe("2026-11-26T00:00:00Z");
const time = TimeField.TimeOfDay.make("09:30");
const items = [{ value: "ada", label: "Ada" }];
const look = {
  label: "Field",
  error: "Fix this",
  status: { type: "warning", message: "Check this" },
} as const;

type Draw = (
  h: Html.H<never>,
  state: { readonly invalid: true; readonly disabled: boolean },
) => View.Input<never>;

const FIELDS: Readonly<Record<string, Draw>> = {
  Autocomplete: (h, state) =>
    Autocomplete(h, { ...look, props: { ...state, items, value: "Ada" } }),
  CheckboxInput: (h, state) =>
    CheckboxInput(h, { ...look, props: { ...state, checked: false } }),
  CheckboxList: (h, state) =>
    CheckboxList(h, { ...look, props: { ...state, value: ["ada"] } }, items),
  DateField: (h, state) =>
    DateField(h, { ...look, props: { ...state, value: today } }),
  DateInput: (h, state) =>
    DateInput(h, {
      ...look,
      hasClear: true,
      props: { ...state, value: today, today },
    }),
  DateRangeInput: (h, state) =>
    DateRangeInput(h, {
      ...look,
      props: { ...state, value: { start: today, end: today }, today },
    }),
  DateTimeInput: (h, state) =>
    DateTimeInput(h, {
      ...look,
      hasClear: true,
      props: { ...state, date: { value: today, today }, time: { value: time } },
    }),
  FileInput: (h, state) => FileInput(h, { ...look, props: state }),
  InputGroup: (h, state) =>
    InputGroup(h, { ...look, props: state }, (inputGroup) => [
      TextInput(h, {
        label: "Amount",
        props: { value: "24", invalid: true },
        inputGroup,
      }),
      Selector(h, {
        label: "Person",
        props: { items, value: "ada" },
        inputGroup,
      }),
    ]),
  MultiSelector: (h, state) =>
    MultiSelector(h, {
      ...look,
      hasClear: true,
      options: items,
      props: { ...state, value: ["ada"] },
    }),
  NumberInput: (h, state) =>
    NumberInput(h, {
      ...look,
      hasNumberSteppers: true,
      props: { ...state, value: 1 },
    }),
  OTPField: (h, state) =>
    OTPField(h, {
      ...look,
      props: { ...state, value: Redacted.make("12"), length: 6 },
    }),
  RadioList: (h, state) =>
    RadioList(h, { ...look, props: { ...state, value: "ada" } }, items),
  Selector: (h, state) =>
    Selector(h, { ...look, props: { ...state, items, value: "ada" } }),
  Slider: (h, state) => Slider(h, { ...look, props: { ...state, value: 40 } }),
  Switch: (h, state) =>
    Switch(h, { ...look, props: { ...state, checked: false } }),
  TextArea: (h, state) =>
    TextArea(h, { ...look, props: { ...state, value: "Ada" } }),
  TextInput: (h, state) =>
    TextInput(h, { ...look, props: { ...state, value: "Ada" } }),
  TimeInput: (h, state) =>
    TimeInput(h, {
      ...look,
      hasClear: true,
      props: { ...state, value: time },
    }),
  Tokenizer: (h, state) =>
    Tokenizer(h, {
      ...look,
      hasClear: true,
      props: { ...state, items, value: ["ada"] },
    }),
  Typeahead: (h, state) =>
    Typeahead(h, { ...look, props: { ...state, items, value: "ada" } }),
};

const form = (draw: Draw, disabled: { fieldset: boolean; field: boolean }) =>
  viewHost((h) =>
    Fieldset.Fieldset(h, {
      props: { disabled: disabled.fieldset },
      view: (fieldset) =>
        fieldset
          .root(h.fieldset)
          .children(
            fieldset.legend(h.div).children("Stock"),
            draw(h, { invalid: true, disabled: disabled.field }),
          ),
    }),
  );

const render = (...options: Parameters<typeof form>) =>
  HtmlServer.renderToHtml(form(...options), {}).pipe(
    Effect.map(({ html }) => html),
  );

const classes = (html: string) => html.match(/class="[^"]*"/gu);

describe("a field in a disabled fieldset", () => {
  it.effect.each(Object.entries(FIELDS))(
    "%s looks disabled and shows its status in place of its error",
    ([, draw]) =>
      Effect.gen(function* () {
        const enabled = yield* render(draw, { fieldset: false, field: false });
        const inFieldset = yield* render(draw, {
          fieldset: true,
          field: false,
        });
        const disabled = yield* render(draw, { fieldset: false, field: true });
        assert.include(enabled, "Fix this");
        assert.include(inFieldset, "Check this");
        assert.notInclude(inFieldset, "Fix this");
        assert.notInclude(inFieldset, 'data-status="error"');
        assert.notDeepEqual(classes(inFieldset), classes(enabled));
        assert.deepStrictEqual(classes(inFieldset), classes(disabled));
      }),
  );

  it.effect.each([
    ["Tokenizer", FIELDS.Tokenizer],
    ["Typeahead", FIELDS.Typeahead],
  ] as const)("%s opens no list when its box is pressed", ([name, draw]) =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(
        form(draw, { fieldset: true, field: false }),
        {},
      );
      yield* play.click(Locator.className(`astryx-${name.toLowerCase()}`));
      yield* play
        .expect(HtmlLocator.role("combobox"))
        .toHaveAttribute("aria-expanded", "false");
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
