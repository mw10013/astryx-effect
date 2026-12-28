// Copyright (c) Meta Platforms, Inc. and affiliates.
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { Button } from "astryx-effect/Button.ts";
import {
  containerReveal,
  revealedContent,
} from "astryx-effect/containerReveal.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Text } from "astryx-effect/Text.ts";
import { defineTheme, Theme } from "astryx-effect/Theme.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { TreeList } from "astryx-effect/TreeList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import {
  Frame,
  Image,
  Lock,
  LockOpen,
  Menu,
  Plus,
  Redo,
  Type,
  Undo,
  X,
} from "lucide-static";

import { inspector } from "./Inspector.ts";
import { Layer, layers, Message, type Panel } from "./model.ts";

const theme = defineTheme({
  name: "canvas-editor",
  typography: {
    heading: {
      family: "Anton",
      fallbacks: 'Haettenschweiler, Impact, "Arial Narrow", sans-serif',
    },
  },
  tokens: { "--text-display-1-leading": "1.02" },
});
const zoomItems = [25, 40, 60, 100].map((n) => ({
  value: String(n / 100),
  label: `${String(n)}%`,
}));
const tabs = ["Salzburg poster", "Brand sheet", "Untitled draft"];
const Model = Schema.Struct({
  layers: Schema.Array(Layer),
  selected: Schema.String,
  zoom: Schema.String,
  menu: Schema.String,
  panel: Schema.String,
  docs: Schema.Array(Schema.String),
  active: Schema.String,
  count: Schema.Number,
  left: Schema.Boolean,
  right: Schema.Boolean,
  tools: Schema.Boolean,
  narrow: Schema.Boolean,
  compact: Schema.Boolean,
  rail: Schema.Number,
  inspector: Schema.Number,
  mode: Schema.Literals(["light", "dark", "system"]),
});
type Model = typeof Model.Type;
const edit = (model: Model, patch: (layer: Layer) => Partial<Layer>) =>
  model.layers.map((layer) =>
    layer.id === model.selected ? { ...layer, ...patch(layer) } : layer,
  );
const dimensions = (panel: typeof Panel.Type, m: Model) =>
  panel === "left"
    ? { size: m.rail, minSize: 176, maxSize: 320 }
    : { size: m.inspector, minSize: 264, maxSize: 400 };
export const CanvasEditor = Html.component({
  name: "CanvasEditor",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    layers,
    selected: "headline",
    zoom: "0.4",
    menu: "",
    panel: "Layers",
    docs: tabs,
    active: "Salzburg poster",
    count: 1,
    left: true,
    right: true,
    tools: true,
    narrow: false,
    compact: false,
    rail: 216,
    inspector: 288,
    mode: "system",
  }),
  update: {
    Numeric: ($, { field, value }) =>
      $.evolve({ layers: () => edit($.model, () => ({ [field]: value })) }),
    Set: ($, { field, value }) =>
      $.evolve({ layers: () => edit($.model, () => ({ [field]: value })) }),
    Toggle: ($, { field }) =>
      $.evolve({
        layers: () => edit($.model, (l) => ({ [field]: !l[field] })),
      }),
    Filter: ($, { field, value }) =>
      $.evolve({
        layers: () =>
          edit($.model, (l) => ({ filters: { ...l.filters, [field]: value } })),
      }),
    Demo: ($, { body }) =>
      $.send(ToastProvider, showToast({ body, uniqueID: body })),
    Lock: ($, { id }) =>
      $.evolve({
        layers: (all) =>
          all.map((l) => (l.id === id ? { ...l, isLocked: !l.isLocked } : l)),
      }),
    Select: ($, { id }) => $.evolve({ selected: id }),
    Resize: ($, { panel, size }) =>
      $.evolve(panel === "left" ? { rail: size } : { inspector: size }),
    Narrow: ($, { panel, value }) =>
      $.evolve(
        panel === "left"
          ? {
              narrow: () => value,
              zoom: (z) => (value && z === "0.4" ? "0.25" : z),
            }
          : { compact: () => value },
      ),
    Panel: ($, { value }) => $.evolve({ panel: value }),
    Zoom: ($, { zoom }) => $.evolve({ zoom }),
    Document: ($, { name }) => $.evolve({ active: name }),
    New: ($) => {
      const count = $.model.count + 1;
      const active = `Untitled ${String(count)}`;
      return $.evolve({ count, active, docs: (docs) => [...docs, active] });
    },
    Close: ($, { name }) => {
      const { docs, active } = $.model;
      const next = docs.filter((d) => d !== name);
      return $.evolve({
        docs: () => next,
        active:
          active === name
            ? (next[docs.indexOf(name)] ?? next.at(-1) ?? "")
            : active,
      });
    },
    Menu: ($, { value }) => $.evolve({ menu: value }),
    Chrome: ($, { field }) =>
      $.evolve({
        left: (v) => (field === "left" ? !v : v),
        right: (v) => (field === "right" ? !v : v),
        tools: (v) => (field === "tools" ? !v : v),
      }),
    Appearance: ($, { value }) => $.evolve({ mode: value }),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(max-width: 839px)", (value) =>
      Message.Narrow({ panel: "left", value }),
    ),
    HtmlSubscription.onMediaQuery("(max-width: 1099px)", (value) =>
      Message.Narrow({ panel: "right", value }),
    ),
  ],
  view: (h, m) =>
    Theme(h, { theme, mode: m.mode, view: (own) => workspace(own, m) }),
});

const workspace = (h: Html.H<Message>, m: Model) => {
  const selected = m.layers.find((l) => l.id === m.selected) ?? m.layers[0];
  if (!selected) return h.div;
  const handle = (panel: typeof Panel.Type) =>
    ResizeHandle(h, {
      key: panel,
      hasDivider: true,
      isReversed: panel === "right",
      label:
        panel === "left" ? "Resize layers panel" : "Resize properties panel",
      resizable: dimensions(panel, m),
      onEmit: {
        Resized: ({ size }) => Message.Resize({ panel, size }),
        Committed: () => undefined,
        Toggled: () => undefined,
      },
    });
  const action = (
    label: string,
    icon: string,
    onPress: Message = Message.Demo({ body: label }),
  ) =>
    IconButton(h, {
      label,
      icon: Icon(h, { icon: svg(icon), size: "sm" }),
      variant: "ghost",
      size: "sm",
      onPress,
    });
  const view = [
    { value: "left", label: "Left panel", checked: m.left },
    { value: "right", label: "Right panel", checked: m.right },
    { value: "tools", label: "Canvas tools", checked: m.tools },
  ];
  const menu = (
    label: string,
    rows: readonly { value: string; label: string; checked?: boolean }[],
  ) =>
    DropdownMenu(h, {
      key: label,
      props: { open: m.menu === label, items: rows },
      items: rows.map((row) =>
        row.checked === undefined
          ? { value: row.value }
          : { type: "checkbox", value: row.value },
      ),
      onEmit: {
        RequestedOpen: () => Message.Menu({ value: label }),
        RequestedClose: () => Message.Menu({ value: "" }),
        Picked: ({ value, checked }) =>
          checked === undefined
            ? value === "new"
              ? Message.New()
              : value === "light" || value === "dark" || value === "system"
                ? Message.Appearance({ value })
                : Message.Demo({ body: value })
            : Message.Chrome({ field: value }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      renderTrigger: ({ trigger }) =>
        label === "Main menu"
          ? IconButton(h, {
              label,
              icon: Icon(h, { icon: svg(Menu) }),
              variant: "ghost",
              element: trigger({ element: h.button }),
            })
          : Button(h, {
              label,
              variant: "primary",
              size: "sm",
              element: trigger({ element: h.button }),
            }),
    });
  const formats = [
    "PNG · 1080 × 1920",
    "JPG · 1080 × 1920",
    "PDF · print ready",
  ].map((label) => ({ label, value: label }));
  const header = HStack(h, {
    gap: 2,
    vAlign: "center",
    width: "100%",
  }).children(
    menu("Main menu", [
      { value: "new", label: "New document" },
      { value: "Save", label: "Save" },
      ...view,
      ...["light", "dark", "system"].map((value) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1),
      })),
    ]),
    h.div
      .style({ display: "flex", flex: "1", overflowX: "auto", minWidth: "0" })
      .attr("role", "group")
      .attr("aria-label", "Open documents")
      .children(
        m.docs.map((name) =>
          HStack(h, { vAlign: "center" }).children(
            Button(h, {
              label: name,
              variant: m.active === name ? "secondary" : "ghost",
              size: "sm",
              onPress: Message.Document({ name }),
            }).attr("aria-current", m.active === name ? "true" : undefined),
            action(`Close ${name}`, X, Message.Close({ name })),
          ),
        ),
      ),
    action("New document", Plus, Message.New()),
    !m.narrow && Text(h, { type: "supporting" }).children("Saved · 2 min ago"),
    menu("Export", formats),
  );
  const left = LayoutPanel(h, {
    resizable: dimensions("left", m),
    label: "Layers and assets",
    padding: 3,
  }).children(
    VStack(h, { gap: 4 }).children(
      SegmentedControl(
        h,
        {
          key: "panel",
          label: "Left panel",
          layout: "fill",
          props: { value: m.panel },
          onEmit: { Picked: ({ value }) => Message.Panel({ value }) },
        },
        ["Layers", "Library"].map((value) => ({ label: value, value })),
      ),
      m.panel === "Layers"
        ? TreeList(h, {
            "aria-label": "Layers",
            density: "compact",
            items: ["text", "image"].map((kind) => ({
              id: `group-${kind}`,
              label: kind === "text" ? "Text" : "Images",
              isExpanded: true,
              children: m.layers
                .filter((l) => l.kind === kind)
                .map((l) => ({
                  isSelected: l.id === m.selected,
                  xstyle: containerReveal({}),
                  endContent: IconButton(h, {
                    label: `${l.isLocked ? "Unlock" : "Lock"} ${l.name}`,
                    icon: Icon(h, {
                      icon: svg(l.isLocked ? Lock : LockOpen),
                      size: "sm",
                    }),
                    variant: "ghost",
                    size: "sm",
                    xstyle: l.isLocked ? undefined : revealedContent(),
                    onPress: Message.Lock({ id: l.id }),
                  }),
                  id: l.id,
                  label: Text(h, {
                    weight: l.id === m.selected ? "semibold" : undefined,
                  }).children(l.name),
                  startContent: Icon(h, {
                    icon: svg(l.kind === "image" ? Image : Type),
                    size: "sm",
                  }),
                  onPress: Message.Select({ id: l.id }),
                })),
            })),
          })
        : ["Frame", "Group", "Text", "Image"].map((value) =>
            Button(h, {
              label: value,
              variant: "ghost",
              onPress: Message.Demo({ body: `Insert ${value}` }),
            }),
          ),
    ),
  );
  const tools = HStack(h, { gap: 1, vAlign: "center" }).children(
    action("Undo", Undo),
    action("Redo", Redo),
    action("Add frame", Frame),
    action("Add text", Type),
    action("Add image", Image),
    Selector(h, {
      label: "Zoom",
      key: "zoom",
      isLabelHidden: true,
      variant: "ghost",
      size: "sm",
      props: { items: zoomItems, value: m.zoom },
      onEmit: {
        Picked: ({ value }) =>
          typeof value === "string" ? Message.Zoom({ zoom: value }) : undefined,
      },
    }),
  );
  return Layout(h, {
    height: "fill",
    padding: 0,
    header: LayoutHeader(h, { hasDivider: true }, header),
    start: m.left && !m.narrow ? [left, handle("left")] : undefined,
    end:
      m.right && !m.compact
        ? [
            handle("right"),
            LayoutPanel(h, {
              resizable: dimensions("right", m),
              label: `${selected.name} properties`,
              padding: 3,
            }).children(inspector(h, selected)),
          ]
        : undefined,
    content: LayoutContent(h, {
      padding: 0,
      isScrollable: false,
      role: "main",
    }).children(
      h.div
        .style({
          display: "flex",
          flexDirection: "column",
          height: "100%",
          background: "var(--color-background-body)",
        })
        .children(
          h.div
            .style({
              flex: "1",
              overflow: "auto",
              padding: spacingVars["--spacing-6"],
            })
            .children(artboard(h, m)),
          m.tools &&
            HStack(h, { hAlign: "center", padding: 2 }).children(tools),
        ),
    ),
  });
};

const px = (value: number) => `${String(value)}px`;
const artboard = (h: Html.H<Message>, m: Model) => {
  const scale = Number(m.zoom);
  return h.div
    .style({
      width: px(1080 * scale),
      overflow: "clip",
      height: px(1920 * scale),
      margin: "auto",
    })
    .children(
      h.div
        .style({
          width: "1080px",
          height: "1920px",
          transformOrigin: "top left",
          transform: `scale(${m.zoom})`,
          position: "relative",
          overflow: "hidden",
          background: "white",
        })
        .children(
          m.layers.toReversed().map((layer) => {
            const f = layer.filters;
            const box = {
              position: "absolute",
              left: px(layer.x),
              top: px(layer.y),
              width: px(layer.width),
              height: px(layer.height),
              borderRadius: px(layer.radius),
              paddingInline: px(layer.paddingInline),
              paddingBlock: px(layer.paddingBlock),
              overflow: "hidden",
              transform: `rotate(${String(layer.rotation)}deg) scale(${layer.flipX ? "-1" : "1"},${layer.flipY ? "-1" : "1"})`,
              border: layer.border ? `2px solid ${layer.border}` : "none",
              boxShadow: layer.shadow
                ? `${[
                    layer.shadowX,
                    layer.shadowY,
                    layer.shadowBlur,
                    layer.shadowSpread,
                  ]
                    .map(px)
                    .join(" ")} ${layer.shadow}`
                : "none",
            };
            if (layer.kind === "image")
              return h.img
                .attrs({
                  src: "/template-assets/moody-scene-vertical-1.png",
                  alt: layer.content,
                })
                .style({
                  ...box,
                  objectFit: layer.fit.toLowerCase(),
                  filter: Object.entries(f)
                    .map(([name, n]) =>
                      name === "hue"
                        ? `hue-rotate(${String(n)}deg)`
                        : `${name}(${String(n)}${name === "blur" ? "px" : "%"})`,
                    )
                    .join(" "),
                });
            const text =
              layer.id === "headline"
                ? Heading(h, { level: 1, type: "display-1" })
                : Text(h, { type: "supporting" });
            return h.div
              .style({
                ...box,
                display: "flex",
                flexDirection: "column",
                justifyContent: layer.alignY,
                textAlign: layer.alignX,
              })
              .children(
                text
                  .style({
                    fontFamily: `"${layer.family}", Haettenschweiler, Impact, "Arial Narrow", sans-serif`,
                    fontWeight:
                      layer.weight === "Bold"
                        ? "700"
                        : layer.weight === "Semibold"
                          ? "600"
                          : layer.weight === "Medium"
                            ? "500"
                            : "400",
                    fontStyle: layer.isItalic ? "italic" : "normal",
                    color: layer.color,
                    fontSize: px(layer.size),
                    lineHeight: String(layer.line / 100),
                    letterSpacing: `${String(layer.tracking / 100)}em`,
                    webkitTextStrokeWidth: px(layer.stroke),
                    textTransform: layer.transform,
                    textDecoration: layer.decoration,
                    textShadow: layer.textShadow
                      ? `${[
                          layer.textShadowX,
                          layer.textShadowY,
                          layer.textShadowBlur,
                        ]
                          .map(px)
                          .join(" ")} ${layer.textShadow}`
                      : "none",
                  })
                  .children(layer.content),
              );
          }),
        ),
    );
};
