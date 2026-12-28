import { TextArea } from "astryx-effect/TextArea.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const TextAreaStates = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 360 }).children(
    TextArea(h, {
      key: "notes",
      isLoading: true,
      label: "Release notes",
      isReadOnly: true,
      rows: 3,
      props: { value: "Fixed the export dialog.\nFaster thumbnails." },
    }),
    TextArea(h, {
      key: "comment",
      disabledMessage: "This discussion is closed.",
      label: "Comment",
      description: "Comments are closed",
      rows: 3,
      props: { value: "", disabled: true },
    }),
  );
