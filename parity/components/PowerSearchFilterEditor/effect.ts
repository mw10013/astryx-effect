import { PowerSearchFilterEditor } from "#astryx-effect/PowerSearchFilterEditor.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  PowerSearchFilterEditor: (h, { props }) =>
    PowerSearchFilterEditor(h, {
      ...props,
      onSave: () => undefined as never,
      onCancel: () => undefined as never,
    }),
};
