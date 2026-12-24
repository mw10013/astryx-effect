import { Button } from "#astryx-effect/Button.ts";
import { Drawer, DrawerHeader } from "#astryx-effect/Drawer.ts";
import { Layout, LayoutContent } from "#astryx-effect/Layout.ts";
import type { DrawField } from "#behavior/effect.ts";

export const draw: DrawField = (h, field) =>
  h.div.children(
    Button(h, { label: "Details", onPress: field.toggled(true) }),
    Drawer(
      h,
      {
        key: "details",
        label: "Details of Ada",
        width: 360,
        hasScrim: field.variant !== "no-scrim",
        purpose: field.variant === "form" ? "form" : "info",
        props: { open: field.isOpen },
        onEmit: {
          RequestedOpen: () => field.toggled(true),
          RequestedClose: () => field.toggled(false),
          Settled: () => undefined,
          Snapped: () => undefined,
        },
      },
      (drawer) =>
        Layout(h, {
          header: DrawerHeader(h, drawer, {
            title: "Ada Lovelace",
            subtitle: "Owner",
            hasClose: true,
          }),
          content: LayoutContent(h).children(
            h.p
              .attr("data-behavior-text", "")
              .children("Ada owns the research team."),
            h.input.attr("type", "text").attr("aria-label", "New name"),
            Button(h, { label: "Save", onPress: field.did("own:save") }),
          ),
        }),
    ),
  );
