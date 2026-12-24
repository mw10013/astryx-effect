import { Token } from "#astryx-effect/Token.ts";
import type { DrawField } from "#behavior/effect.ts";

export const draw: DrawField = (h, field) =>
  Token(h, {
    label: "release",
    isDisabled: field.isDisabled,
    onPress: field.did("field"),
    onRemove: field.did("own:remove"),
  });
