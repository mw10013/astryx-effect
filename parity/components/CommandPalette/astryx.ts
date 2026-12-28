import {
  CommandPalette,
  CommandPaletteFooter,
  CommandPaletteInput,
} from "@astryxdesign/core/CommandPalette";
import { Icon } from "@astryxdesign/core/Icon";
import { Kbd } from "@astryxdesign/core/Kbd";
import { createStaticSource } from "@astryxdesign/core/Typeahead";
import { createElement, Fragment, useMemo } from "react";

import type { CommandPaletteItem } from "#astryx-effect/CommandPalette.ts";
import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

import type { CommandPaletteProps } from "./cases.ts";

const iconOf = (icon: CommandPaletteItem["icon"]) =>
  icon === undefined || typeof icon === "string" ? icon : glyphComponent(icon);

const Palette = ({
  items,
  isModal,
  placeholder,
  footer,
  ...look
}: CommandPaletteProps) => {
  const searchSource = useMemo(
    () =>
      createStaticSource(
        items.map(({ value, ...item }) => ({
          id: value,
          label: item.label,
          auxiliaryData: item,
        })),
      ),
    [items],
  );
  return createElement(loose(CommandPalette), {
    ...look,
    isOpen: true,
    isInline: isModal !== true,
    onOpenChange: () => undefined,
    searchSource,
    input:
      placeholder === undefined
        ? undefined
        : createElement(CommandPaletteInput, { placeholder }),
    footer:
      footer === undefined
        ? undefined
        : createElement(CommandPaletteFooter, null, footer),
    renderItem: ({
      auxiliaryData: { icon, label, shortcut },
    }: {
      auxiliaryData: Omit<CommandPaletteItem, "value">;
    }) =>
      createElement(
        Fragment,
        null,
        icon !== undefined &&
          createElement(loose(Icon), {
            icon: iconOf(icon),
            size: "sm",
            color: "secondary",
          }),
        createElement("span", { style: { flex: 1, minWidth: 0 } }, label),
        shortcut !== undefined && createElement(Kbd, { keys: shortcut }),
      ),
  });
};

export const renderers: Renderers = {
  CommandPalette: (node) => createElement(Palette, node.props),
};
