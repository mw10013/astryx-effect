/**
 * Several fields under one legend, such as a billing address: the kit's
 * `Fieldset`. Astryx has none, so the legend is `Text`'s `large` type, the
 * description its `supporting` type, and the fields sit `FormLayout`'s gap
 * apart. A `FormLayout` inside arranges them any other way.
 *
 * `props.disabled` disables every field inside, as `effect/ui/kit/Fieldset`
 * documents it.
 *
 * One value with one label, such as a list of checkboxes, is a field of its
 * own: use `CheckboxList` or `RadioList`.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitFieldset from "effect/ui/kit/Fieldset";
import type * as View from "effect/ui/View";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import { Text } from "./Text.ts";

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-4"],
    minWidth: 0,
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
  },
  header: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
  },
});

export interface FieldsetLookProps {
  /** The legend, which names the group. */
  readonly label: string;
  /** Drawn under the legend; it describes the group. */
  readonly description?: string | undefined;
  /** StyleX styles merged after the fieldset's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Fieldset`'s `key` and `props`. */
export interface FieldsetProps extends FieldsetLookProps {
  /** Tells two fieldsets under one parent apart. */
  readonly key?: string | undefined;
  readonly props?: KitFieldset.FieldsetProps | undefined;
}

/** The kit's `Fieldset`: the legend, the description, then `children`, the fields. */
export const Fieldset = <M, R = never>(
  h: Html.H<M>,
  props: FieldsetProps,
  children: View.Children<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const descriptionId =
    props.description === undefined
      ? undefined
      : h.id("fieldset-description", props.key ?? props.label);
  return KitFieldset.Fieldset(h, {
    key: props.key,
    props: props.props ?? {},
    view: (fieldset) =>
      withStyleX(
        withThemeProps(fieldset.root(elementOf(h, "fieldset")), "fieldset", {}),
        [styles.root, props.xstyle],
      )
        .attr("aria-describedby", descriptionId)
        .children(
          withStyleX(elementOf(h, "div"), styles.header).children(
            fieldset
              .legend(
                Text(h, {
                  as: "div",
                  type: "large",
                  display: "block",
                  color: fieldset.disabled ? "disabled" : "primary",
                }),
              )
              .children(props.label),
            props.description !== undefined &&
              Text(h, { type: "supporting", display: "block" })
                .attr("id", descriptionId)
                .children(props.description),
          ),
          children,
        ),
  });
};
