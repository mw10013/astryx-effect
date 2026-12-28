/**
 * A typed date with no calendar: the kit's `DateField` inside its `Field`.
 * Astryx has no such field, so it is drawn as `TextInput`: its box, text and
 * sizes, with the label, description and message of `fieldParts.ts`.
 *
 * Use it for a date the user knows by heart and a calendar would only slow
 * down, such as a birth date. Use `DateInput` for a date to choose, such as a
 * delivery day.
 *
 * The behavior is the kit's, as `effect/ui/kit/DateField` and
 * `effect/ui/kit/Field` document it. Dates read and print in `LOCALE`.
 *
 * Left out: `TextInput`'s `inputGroup`.
 */

import type * as Html from "effect/ui/html/Html";
import * as KitDateField from "effect/ui/kit/DateField";
import type * as Field from "effect/ui/kit/Field";
import type * as View from "effect/ui/View";

import {
  attachedStatusIcon,
  type FieldLookProps,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import {
  inputRowSizeStyles,
  type TextInputSize,
  textInputStyles,
} from "./TextInput.ts";

/** The props that draw the field, with the names `TextInput` gives them. */
export interface DateFieldLookProps extends FieldLookProps {
  /** `md` by default. */
  readonly size?: TextInputSize | undefined;
  /** The input's text while it is empty; the kit's `pattern`, "mm/dd/yyyy", by default. */
  readonly placeholder?: string | undefined;
  /** The native `autocomplete`, such as `bday`. */
  readonly autoComplete?: string | undefined;
}

export interface DateFieldOptions<M>
  extends
    DateFieldLookProps,
    Pick<
      View.Child.Options<
        KitDateField.DateFieldProps,
        KitDateField.DateFieldEvents,
        M
      >,
      "key" | "onEmit"
    > {
  /** The kit's props, whose `required` is `isRequired`, and `Field`'s `invalid`. */
  readonly props: Omit<KitDateField.DateFieldProps, "locale" | "required"> &
    Pick<Field.FieldProps, "invalid">;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

/** A labelled date field with `TextInput`'s look. */
export const DateField = <M>(h: Html.H<M>, options: DateFieldOptions<M>) => {
  const size = options.size ?? "md";
  const { invalid, ...props } = options.props;
  return TextField(h, {
    id: "date-field",
    key: options.key,
    look: options,
    props: { disabled: props.disabled, invalid },
    error: options.error,
    control: ({
      control,
      status,
      isAttached,
      isDisabled,
      isRequired,
      describedBy,
    }) =>
      KitDateField.DateField(h, {
        props: {
          ...props,
          disabled: isDisabled,
          required: isRequired,
          locale: LOCALE,
        },
        onEmit: options.onEmit,
        view: (date) =>
          withStyleX(
            withThemeProps(elementOf(h, "div"), "date-field", {
              size,
              status,
            }),
            [
              wrapperStyles.base,
              wrapperStyles.textField,
              inputRowSizeStyles[size],
              isDisabled && wrapperStyles.disabled,
              statusBoxStyles(status, isDisabled),
              options.controlXstyle,
            ],
          ).children(
            withStyleX(
              date.input(
                control(h.input.attr("autocomplete", options.autoComplete)),
              ),
              [
                textInputStyles.input,
                isDisabled && textInputStyles.inputDisabled,
              ],
            )
              .attr("placeholder", options.placeholder ?? date.pattern)
              .attr("aria-describedby", describedBy),
            attachedStatusIcon(h, status, isAttached),
          ),
      }),
  });
};
