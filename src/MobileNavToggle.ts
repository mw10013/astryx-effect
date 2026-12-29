// Copyright (c) Meta Platforms, Inc. and affiliates.

import type * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import type { DrawerParts } from "./Drawer.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import { elementOf, type OmittedProps } from "./internal.ts";

export interface MobileNavToggleProps<M> {
  readonly trigger: DrawerParts["trigger"];
  readonly label?: string | undefined;
  readonly children?: View.Content<M>;
  readonly "data-testid"?: string | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const MobileNavToggleOmittedProps = {} satisfies OmittedProps;

export const MobileNavToggle = <M>(
  h: Html.H<M>,
  props: MobileNavToggleProps<M>,
) =>
  IconButton(h, {
    label: props.label ?? "Open navigation",
    variant: "ghost",
    icon: props.children ?? Icon(h, { icon: "menu", size: "sm" }),
    element: props.trigger(elementOf(h, "button")),
    xstyle: props.xstyle,
  }).attr("data-testid", props["data-testid"] ?? "mobile-nav-toggle");
