import { HStack } from "astryx-effect/HStack.ts";
import { Selector } from "astryx-effect/Selector.ts";
import type * as Html from "effect/ui/html/Html";

export const SelectorLoading = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, wrap: "wrap" }).children(
    Selector(h, {
      key: "loading",
      label: "Branch",
      isLoading: true,
      width: 240,
      props: { items: [], value: null, placeholder: "Loading branches" },
    }),
    Selector(h, {
      key: "empty",
      label: "Tag",
      emptyText: "This repository has no tags",
      width: 240,
      props: { items: [], value: null, placeholder: "Pick a tag" },
    }),
  );
