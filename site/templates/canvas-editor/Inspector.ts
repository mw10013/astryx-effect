// Copyright (c) Meta Platforms, Inc. and affiliates.
// Inspector from Astryx 0.7.35 templates/pages/canvas-editor/page.tsx.

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { FOCUS_OWNER, focusOwnerStyles } from "astryx-effect/focusOwner.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { Section } from "astryx-effect/Section.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Slider } from "astryx-effect/Slider.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Baseline,
  CaseLower,
  CaseSensitive,
  CaseUpper,
  FlipHorizontal,
  FlipVertical,
  FoldVertical,
  Italic,
  Minus,
  PanelLeftRightDashed,
  PanelTopBottomDashed,
  RotateCcw,
  RotateCw,
  Scan,
  SquareRoundCorner,
  SquareSquare,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  TextAlignStart,
  TriangleRight,
  Underline,
  X,
} from "lucide-static";

import { type Layer, Message } from "./model.ts";

const styles = stylex.create({
  labelColumn: { flexShrink: 0 },
  swatch: {
    width: "var(--spacing-7)",
    height: "var(--spacing-7)",
    flexShrink: 0,
    padding: 0,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "var(--color-border-emphasized)",
    borderRadius: "var(--radius-element)",
    cursor: "pointer",
    backgroundImage:
      "linear-gradient(45deg, transparent 45%, var(--color-border-emphasized) 45% 55%, transparent 55%)",
  },
  swatchFilled: { backgroundImage: "none" },
  sourceThumbnail: { width: "var(--spacing-7)" },
});

const axis = (d: string) =>
  svg(
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${d}"/></svg>`,
  );
const dimensions = {
  x: axis("M7 6l10 12M17 6L7 18"),
  y: axis("M7 6l5 7 5-7M12 13v5"),
  width: axis("M4 6l4 12 4-12 4 12 4-12"),
  height: axis("M7 6v12M17 6v12M7 12h10"),
};

const filters = [
  ["blur", "Blur", 20],
  ["brightness", "Brightness", 200],
  ["contrast", "Contrast", 200],
  ["grayscale", "Grayscale", 100],
  ["hue", "Hue", 360],
  ["invert", "Invert", 100],
  ["opacity", "Opacity", 100],
  ["saturate", "Saturate", 200],
  ["sepia", "Sepia", 100],
] as const;

type Content = View.Input<Message>;
type NumericField = {
  [K in keyof Layer]: Layer[K] extends number ? K : never;
}[keyof Layer];

export const inspector = (h: Html.H<Message>, layer: Layer) => {
  const key = (field: string) => `inspector-${layer.id}-${field}`;
  const fill = (child: Content) =>
    VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(child);
  const section = (title: string, ...children: Content[]) =>
    Section(
      h,
      { padding: 3, dividers: ["bottom"] },
      VStack(h, { gap: 3 }).children(
        Text(h, { type: "label", weight: "semibold" }).children(title),
        ...children,
      ),
    );
  const row = (label: string, children: Content, width = 80) =>
    HStack(h, { gap: 2, vAlign: "center" }).children(
      HStack(h, { width, xstyle: styles.labelColumn }).children(
        Text(h, { type: "label", color: "secondary", maxLines: 1 }).children(
          label,
        ),
      ),
      fill(
        HStack(h, {
          gap: 1,
          vAlign: "center",
          hAlign: label === "Flip" ? "end" : "start",
        }).children(children),
      ),
    );
  const button = (
    label: string,
    icon: string,
    onPress: Message,
    disabled = false,
  ) =>
    IconButton(h, {
      label,
      variant: "ghost",
      size: "sm",
      icon: Icon(h, { icon: svg(icon), size: "sm" }),
      onPress,
      props: { disabled },
    });
  const number = (
    field: NumericField,
    label: string,
    startIcon?: Glyph,
    hasNumberSteppers = false,
  ) => {
    const change = ({ value }: { value: number | null }) =>
      Message.Numeric({ field, value: value ?? 0 });
    return fill(
      NumberInput(h, {
        key: key(field),
        label,
        isLabelHidden: true,
        size: "sm",
        startIcon,
        hasNumberSteppers,
        props: { value: layer[field] },
        onEmit: { Updated: change, Committed: change },
      }),
    );
  };
  const selector = (
    field: "family" | "weight" | "fit",
    label: string,
    options: readonly string[],
  ) =>
    fill(
      Selector(h, {
        key: key(field),
        label,
        isLabelHidden: true,
        size: "sm",
        props: {
          value: layer[field],
          items: options.map((value) => ({ label: value, value })),
        },
        onEmit: {
          Picked: ({ value }) =>
            typeof value === "string"
              ? Message.Set({ field, value })
              : undefined,
        },
      }),
    );
  const segments = (
    field: "alignX" | "alignY" | "isItalic" | "decoration" | "transform",
    label: string,
    items: readonly (readonly [string, string, string])[],
  ) =>
    fill(
      SegmentedControl(
        h,
        {
          key: key(field),
          label,
          size: "sm",
          layout: "fill",
          props: {
            value:
              field === "isItalic"
                ? layer.isItalic
                  ? "italic"
                  : "normal"
                : layer[field],
          },
          onEmit: {
            Picked: ({ value }) =>
              field === "isItalic"
                ? Message.Toggle({ field })
                : Message.Set({ field, value }),
          },
        },
        items.map(([value, label, icon]) => ({
          value,
          label,
          isLabelHidden: true,
          icon: Icon(h, { icon: svg(icon), size: "sm" }),
        })),
      ),
    );
  const color = (
    field: "border" | "shadow" | "fill" | "color" | "textShadow",
    label: string,
    name = label,
  ) => {
    const value = layer[field];
    const change = ({ value }: { value: string }) =>
      Message.Set({ field, value });
    const open = (value: string) => Message.Set({ field: "swatch", value });
    return row(label, [
      fill(
        TextInput(h, {
          key: key(field),
          label: name,
          isLabelHidden: true,
          size: "sm",
          placeholder: field === "color" ? undefined : "Add…",
          props: { value },
          onUpdate: change,
        }),
      ),
      Popover(h, {
        key: key(`${field}-swatch`),
        label: name,
        width: 248,
        props: { open: layer.swatch === field, side: "left", align: "start" },
        onEmit: {
          RequestedOpen: () => open(field),
          RequestedClose: () => open(""),
          Settled: () => undefined,
        },
        content: VStack(h, { gap: 3 }).children(
          Text(h, { type: "label", weight: "semibold" }).children(name),
          h.input
            .attr("type", "color")
            .attr("aria-label", name)
            .value(value || "#ffffff")
            .on("input", change),
          (field === "shadow" || field === "textShadow") &&
            VStack(h, { gap: 2 }).children(
              (["X", "Y", "Blur", "Spread"] as const).map((part) =>
                row(
                  part,
                  number(
                    `${field}${part}`,
                    `${name} ${part.toLowerCase()}`,
                    undefined,
                    true,
                  ),
                  56,
                ),
              ),
            ),
        ),
        view: (popover) =>
          popover
            .trigger({ element: h.button })
            .attr("aria-label", `${name}, ${value || "not set"}`)
            .class(
              stylex.props(styles.swatch, value !== "" && styles.swatchFilled)
                .className ?? "",
            )
            .style({ backgroundColor: value || "transparent" }),
      }),
      field !== "color" &&
        button(`Clear ${name.toLowerCase()}`, X, change({ value: "" }), !value),
    ]);
  };
  const filterRows = () =>
    filters.map(([field, label, max]) => {
      const value = layer.filters[field] ?? 0;
      const change = ({ value }: { value: number | null }) =>
        Message.Filter({ field, value: value ?? 0 });
      return row(label, [
        fill(
          Slider(h, {
            key: key(`${field}-slider`),
            label: `${label} slider`,
            isLabelHidden: true,
            valueDisplay: "none",
            props: { value, min: 0, max },
            onEmit: {
              Moved: ({ value }) => change({ value: Number(value) }),
              Committed: () => undefined,
            },
          }),
        ),
        VStack(h, { width: 64 }).children(
          NumberInput(h, {
            key: key(field),
            label,
            isLabelHidden: true,
            size: "sm",
            props: { value, min: 0, max },
            onEmit: { Updated: change, Committed: change },
          }),
        ),
      ]);
    });
  return VStack(h, { gap: 0 }).children(
    section(
      "Layout",
      row("Padding", [
        number(
          "paddingInline",
          "Horizontal padding",
          svg(PanelLeftRightDashed),
        ),
        number("paddingBlock", "Vertical padding", svg(PanelTopBottomDashed)),
        button(
          "Set padding per side",
          SquareSquare,
          Message.Demo({
            body: "Demo: padding fields for each side would open here",
          }),
        ),
      ]),
    ),
    section(
      "Layer",
      row("Position", [
        number("x", "Horizontal position", dimensions.x),
        number("y", "Vertical position", dimensions.y),
      ]),
      row("Size", [
        number("width", "Width", dimensions.width),
        number("height", "Height", dimensions.height),
      ]),
    ),
    section(
      "Styles",
      row("Radius", [
        number("radius", "Corner radius", svg(SquareRoundCorner)),
        button(
          "Set radius per corner",
          Scan,
          Message.Demo({
            body: "Demo: radius fields for each corner would open here",
          }),
        ),
      ]),
      color("border", "Border"),
      color("shadow", "Shadow", "Box shadow"),
      color("fill", "Fill"),
    ),
    section(
      "Transforms",
      row("Rotate", [
        number("rotation", "Rotation", svg(TriangleRight)),
        button(
          "Rotate counterclockwise",
          RotateCcw,
          Message.Numeric({
            field: "rotation",
            value: (layer.rotation + 270) % 360,
          }),
        ),
        button(
          "Rotate clockwise",
          RotateCw,
          Message.Numeric({
            field: "rotation",
            value: (layer.rotation + 90) % 360,
          }),
        ),
      ]),
      row("Flip", [
        button(
          "Flip horizontally",
          FlipHorizontal,
          Message.Toggle({ field: "flipX" }),
        ),
        button(
          "Flip vertically",
          FlipVertical,
          Message.Toggle({ field: "flipY" }),
        ),
      ]),
    ),
    layer.kind === "text"
      ? section(
          "Text",
          TextArea(h, {
            key: key("content"),
            label: "Content",
            isLabelHidden: true,
            size: "sm",
            rows: 2,
            props: { value: layer.content },
            onUpdate: ({ value }) => Message.Set({ field: "content", value }),
          }),
          row(
            "Font",
            selector("family", "Font family", [
              "Anton",
              "Archivo Black",
              "Bebas Neue",
              "Inter Tight",
            ]),
          ),
          row(
            "Weight",
            selector("weight", "Font weight", [
              "Regular",
              "Medium",
              "Semibold",
              "Bold",
            ]),
          ),
          color("color", "Color", "Text colour"),
          row("Size", number("size", "Size", undefined, true)),
          row("Line", number("line", "Line", undefined, true)),
          row("Spacing", number("tracking", "Spacing", undefined, true)),
          row(
            "Align",
            segments("alignX", "Horizontal alignment", [
              ["start", "Align left", TextAlignStart],
              ["center", "Align centre", TextAlignCenter],
              ["end", "Align right", TextAlignEnd],
              ["justify", "Justify", TextAlignJustify],
            ]),
          ),
          row(
            "Align",
            segments("alignY", "Vertical alignment", [
              ["start", "Align top", ArrowUpToLine],
              ["center", "Align middle", FoldVertical],
              ["end", "Align bottom", ArrowDownToLine],
            ]),
          ),
          row(
            "Style",
            segments("isItalic", "Font style", [
              ["normal", "Regular", Baseline],
              ["italic", "Italic", Italic],
            ]),
          ),
          row(
            "Decoration",
            segments("decoration", "Text decoration", [
              ["none", "No decoration", CaseSensitive],
              ["underline", "Underline", Underline],
              ["line-through", "Strikethrough", Strikethrough],
            ]),
          ),
          row(
            "Transform",
            segments("transform", "Text transform", [
              ["none", "As typed", Minus],
              ["capitalize", "Capitalise", CaseSensitive],
              ["uppercase", "Uppercase", CaseUpper],
              ["lowercase", "Lowercase", CaseLower],
            ]),
          ),
          color("textShadow", "Shadow", "Text shadow"),
          row("Stroke", [
            number("stroke", "Text stroke"),
            button(
              "Clear stroke",
              X,
              Message.Numeric({ field: "stroke", value: 0 }),
              !layer.stroke,
            ),
          ]),
        )
      : [
          section(
            "Image",
            row("Edit", [
              fill(
                TextInput(h, {
                  key: key("imageName"),
                  label: "Image source",
                  isLabelHidden: true,
                  size: "sm",
                  props: { value: layer.imageName },
                  isReadOnly: true,
                }),
              ),
              h.label
                .class(
                  stylex.props(focusOwnerStyles.focusWithinOwner).className ??
                    "",
                )
                .children(
                  h.input
                    .attr("type", "file")
                    .attr(FOCUS_OWNER, "")
                    .attr("accept", "image/*")
                    .attr("aria-label", "Replace image")
                    .style({
                      position: "absolute",
                      opacity: "0",
                      width: "28px",
                      height: "28px",
                      cursor: "pointer",
                      zIndex: "1",
                    })
                    .on("input", ({ files }) =>
                      files[0] === undefined
                        ? undefined
                        : Message.Set({
                            field: "imageName",
                            value: files[0].name,
                          }),
                    ),
                  Thumbnail(h, {
                    src: "/template-assets/moody-scene-vertical-1.png",
                    alt: `Current image, ${layer.imageName}`,
                    xstyle: styles.sourceThumbnail,
                  }),
                ),
            ]),
            row(
              "Fit",
              selector("fit", "Image fit", ["Cover", "Contain", "Fill"]),
            ),
          ),
          section("Filters", filterRows()),
        ],
  );
};
