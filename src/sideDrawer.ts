import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Drawer from "effect/ui/kit/Drawer";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const TrackDirection = Mount.makeStream(
  "AstryxSideDrawer.TrackDirection",
  {},
  (content: HTMLElement) =>
    Stream.callback<boolean>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const read = () => {
            Queue.offerUnsafe(
              queue,
              getComputedStyle(content).direction === "rtl",
            );
          };
          const observer = new MutationObserver(read);
          for (
            let node: HTMLElement | null = content;
            node;
            node = node.parentElement
          ) {
            observer.observe(node, {
              attributes: true,
              attributeFilter: ["dir", "class", "style"],
            });
          }
          content.addEventListener("focusin", read);
          read();
          return { observer, read };
        }),
        ({ observer, read }) =>
          Effect.sync(() => {
            observer.disconnect();
            content.removeEventListener("focusin", read);
          }),
      ),
    ).pipe(Stream.changes),
);

const Message = UiSchema.TaggedEnum({
  ReadDirection: { rtl: Schema.Boolean },
  Forward: { event: Drawer.DrawerEvents },
});

export const SideDrawer = Html.component({
  name: "AstryxSideDrawer",
  props: Schema.Struct({
    ...Drawer.DrawerProps.fields,
    side: Schema.Literals(["start", "end"]),
  }),
  model: Schema.Boolean,
  message: Message,
  events: Drawer.DrawerEvents,
  restore: false,
}).make({
  init: () => false,
  update: {
    ReadDirection: ($, { rtl }) => $.set(rtl),
    Forward: ($, { event }) => $.emit(event),
  },
  parts: (p, rtl) => {
    const { side, ...props } = p.props;
    return p.child(Drawer.Drawer, {
      props: {
        ...props,
        swipeDirection: (side === "start") === rtl ? "right" : "left",
      },
      onEmit: {
        RequestedClose: (event) => Message.Forward({ event }),
        RequestedOpen: (event) => Message.Forward({ event }),
        Settled: (event) => Message.Forward({ event }),
        Snapped: (event) => Message.Forward({ event }),
      },
      parts: (drawer) => ({
        ...drawer,
        content: p.part(drawer.content, (b) =>
          b.onMount(
            TrackDirection().pipe(
              Mount.map((rtl) => Message.ReadDirection({ rtl })),
            ),
          ),
        ),
      }),
    });
  },
});
