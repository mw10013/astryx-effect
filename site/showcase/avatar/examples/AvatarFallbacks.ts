import { Avatar } from "astryx-effect/Avatar.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#7c3aed"/><circle cx="24" cy="19" r="9" fill="#ede9fe"/><path d="M8 48c2-11 9-16 16-16s14 5 16 16z" fill="#ede9fe"/></svg>',
)}`;
// A picture that fails to decode.
const BROKEN = "data:image/png;base64,AAAA";

const labelled = <M>(h: Html.H<M>, caption: string, avatar: View.Input<M>) =>
  VStack(h, { gap: 2, hAlign: "center" }).children(
    avatar,
    Text(h, { type: "supporting", color: "secondary" }).children(caption),
  );

export const AvatarFallbacks = Html.component({
  name: "AvatarFallbacks",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 6, wrap: "wrap", vAlign: "start" }).children(
      labelled(
        h,
        "Picture",
        Avatar(h, {
          key: "picture",
          name: "Jane Doe",
          size: "lg",
          props: { src: PICTURE },
        }),
      ),
      labelled(
        h,
        "Fallback picture",
        Avatar(h, {
          key: "fallback",
          name: "Jane Doe",
          size: "lg",
          props: { src: BROKEN },
          fallbackSrc: PICTURE,
        }),
      ),
      labelled(
        h,
        "Initials",
        Avatar(h, {
          key: "initials",
          name: "Jane Doe",
          size: "lg",
          props: { src: BROKEN },
        }),
      ),
      labelled(h, "No name", Avatar(h, { key: "icon", size: "lg" })),
    ),
});
