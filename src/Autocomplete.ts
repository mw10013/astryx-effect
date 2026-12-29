/**
 * A text field that suggests completions: the kit's `Autocomplete` inside
 * `fieldParts.ts`'s field. Astryx has none, so it is drawn as `Typeahead`:
 * its box, popup, rows, empty text and clear button.
 *
 * Use it when any text will do and the list only saves typing, such as a job
 * title or a search box: the text is the value. Use `Typeahead` when the
 * value must be one of the items, such as a customer.
 *
 * The behavior is the kit's, as `effect/ui/kit/Autocomplete` documents it.
 * The port holds only whether the list shows.
 */

import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Html from "effect/ui/html/Html";
import * as KitAutocomplete from "effect/ui/kit/Autocomplete";
import * as UiSchema from "effect/ui/UiSchema";

import { TextField } from "./fieldParts.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import { layerGutter } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { scopeOf } from "./scope.ts";
import { typeaheadBox, type TypeaheadLookProps } from "./Typeahead.ts";

/**
 * The kit's `AutocompleteProps` without `open`, which the field holds,
 * `locale`, which is `LOCALE`, and the layouts the field doesn't draw.
 */
export const AutocompleteProps = Schema.Struct(
  Struct.omit(KitAutocomplete.AutocompleteProps.fields, [
    "open",
    "locale",
    "inline",
    "inputInPopup",
    "grid",
  ]),
);
export type AutocompleteProps = typeof AutocompleteProps.Type;

const Update = {
  value: Schema.String,
  reason: KitAutocomplete.AutocompleteChangeReason,
};

/** What the field emits: the kit's `Updated`. */
export const AutocompleteEvents = UiSchema.TaggedEnum({ Updated: Update });

const AutocompleteMessage = UiSchema.TaggedEnum({
  RequestedOpenAutocomplete: {},
  RequestedCloseAutocomplete: {},
  UpdatedAutocomplete: Update,
});

const HeldAutocomplete = Html.component({
  name: "AstryxAutocomplete",
  props: AutocompleteProps,
  model: Schema.Struct({ open: Schema.Boolean }),
  message: AutocompleteMessage,
  events: AutocompleteEvents,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpenAutocomplete: ($) => $.evolve({ open: true }),
    RequestedCloseAutocomplete: ($) => $.evolve({ open: false }),
    UpdatedAutocomplete: ($, { value, reason }) =>
      $.emit(AutocompleteEvents.Updated({ value, reason })),
  },
  parts: (p, model) =>
    p.child(KitAutocomplete.Autocomplete, {
      props: { ...p.props, open: model.open, locale: LOCALE },
      onEmit: {
        RequestedOpen: () => AutocompleteMessage.RequestedOpenAutocomplete(),
        RequestedClose: () => AutocompleteMessage.RequestedCloseAutocomplete(),
        Updated: ({ value, reason }) =>
          AutocompleteMessage.UpdatedAutocomplete({ value, reason }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (autocomplete) => autocomplete,
    }),
});

type HeldOptions<M> = Parameters<typeof HeldAutocomplete<M>>[1];

/** The props that draw the field, with the names `Typeahead` gives them. */
export interface AutocompleteLookProps extends Omit<
  TypeaheadLookProps<never>,
  "renderItem" | "openingQuery"
> {
  /** The input's text while it is empty. */
  readonly placeholder?: string | undefined;
}

export interface AutocompleteOptions<M> extends AutocompleteLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, and `Field`'s `invalid`. `limit` is 10 by default. */
  readonly props: AutocompleteProps & {
    readonly invalid?: boolean | undefined;
  };
  /** The kit's `Updated`: the text, typed, picked or cleared. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the field sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * field draws only its bordered box and popup, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

/**
 * A labelled text field with `Typeahead`'s look: the bordered box with the
 * input and the clear button, and the popup of suggestions.
 */
export const Autocomplete = <M>(
  h: Html.H<M>,
  options: AutocompleteOptions<M>,
) => {
  const group = options.inputGroup;
  const { invalid: _invalid, ...props } = options.props;
  return TextField(h, {
    id: "autocomplete",
    key: options.key,
    look: options,
    props: options.props,
    error: options.error,
    inputGroup: group,
    control: (field) =>
      HeldAutocomplete(h, {
        key: options.key,
        props: {
          align: "start",
          sideOffset: 4,
          limit: 10,
          ...props,
          collisionPadding: layerGutter(scopeOf(h), props.collisionPadding),
          disabled: field.isDisabled,
          required: props.required ?? field.isRequired,
        },
        onEmit: options.onEmit,
        view: (autocomplete) =>
          typeaheadBox(h, { ...autocomplete, selectedItems: [] }, field, {
            ...options,
            theme: "autocomplete",
            size: options.size ?? group?.size ?? "md",
            element: h.input,
            placeholder: options.placeholder,
            clearLabel: `Clear ${options.label}`,
          }),
      }),
  });
};
