import type {
  DialogHeaderProps as PortDialogHeaderProps,
  DialogProps as PortDialogProps,
} from "#astryx-effect/Dialog.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { LONG } from "#parity/shared/cases.ts";

/**
 * A dialog drawn in place, `isInline`, as Astryx draws one for its docs, or
 * `isModal`, open in the top layer over a backdrop, which the script
 * screenshots across the viewport. Its content is Astryx's `Layout`: a
 * `DialogHeader`, the body in a `LayoutContent`, and the buttons in a
 * `LayoutFooter`.
 */
export interface DialogProps {
  readonly dialog: Pick<
    PortDialogProps<never>,
    "width" | "maxHeight" | "padding" | "variant" | "position"
  >;
  readonly isModal?: boolean | undefined;
  /**
   * Its `onOpenChange` draws the close button; `startContent` and
   * `endContent` are the labels of ghost buttons in those slots.
   */
  readonly header?:
    | (Omit<
        PortDialogHeaderProps<never>,
        "title" | "subtitle" | "onOpenChange" | "startContent" | "endContent"
      > & {
        readonly title: string;
        readonly subtitle?: string | undefined;
        readonly hasClose?: boolean | undefined;
        readonly startContent?: string | undefined;
        readonly endContent?: string | undefined;
      })
    | undefined;
  readonly isWithoutLayout?: boolean | undefined;
  readonly body: string;
  readonly footer?:
    | {
        readonly buttons: readonly NodeOf<"Button">["props"][];
        readonly hasDivider?: boolean | undefined;
      }
    | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Dialog: {
      readonly props: DialogProps;
      readonly children: readonly [];
    };
  }
}

const BODY =
  "The whole folder moves to the Trash, with every image and note in it.";
const HEADER = {
  title: "Trash folder?",
  subtitle: "Stash/models/model-001",
  hasClose: true,
} as const;
const FOOTER = {
  buttons: [
    { label: "Cancel", variant: "ghost" },
    { label: "Move to Trash", variant: "destructive" },
  ],
} as const satisfies DialogProps["footer"];
const dialog = (props: Partial<DialogProps> = {}): Node => ({
  component: "Dialog",
  props: { dialog: {}, header: HEADER, body: BODY, footer: FOOTER, ...props },
  children: [],
});
export const cases: readonly Case[] = [
  {
    id: "dialog-width-560",
    width: 560,
    node: dialog({ dialog: { width: 560 } }),
  },
  {
    // Astryx's default width, 400.
    id: "dialog-default",
    width: 400,
    node: dialog(),
  },
  ...([2, 6] as const).map((padding) => ({
    id: `dialog-padding-${String(padding)}`,
    width: 400,
    node: dialog({ dialog: { padding } }),
  })),
  {
    id: "dialog-title-only",
    width: 400,
    node: dialog({ header: { title: "Rename folder" } }),
  },
  {
    id: "dialog-no-close",
    width: 400,
    node: dialog({
      header: { title: "Rename folder", subtitle: "Stash/models/model-001" },
    }),
  },
  {
    id: "dialog-dividers",
    width: 400,
    node: dialog({
      header: { ...HEADER, hasDivider: true },
      footer: { ...FOOTER, hasDivider: true },
    }),
  },
  {
    // Without a header or footer, the content takes the outer padding.
    id: "dialog-body-only",
    width: 400,
    node: {
      component: "Dialog",
      props: { dialog: {}, body: BODY },
      children: [],
    },
  },
  {
    id: "dialog-no-footer",
    width: 400,
    node: {
      component: "Dialog",
      props: { dialog: {}, header: HEADER, body: BODY },
      children: [],
    },
  },
  {
    // The content scrolls inside the dialog's maximum height.
    id: "dialog-max-height",
    width: 400,
    node: dialog({
      dialog: { maxHeight: 160 },
      body: `${BODY} ${BODY} ${BODY}`,
    }),
  },
  {
    id: "dialog-header-start-end-content",
    width: 400,
    node: dialog({
      header: { ...HEADER, startContent: "Back", endContent: "Help" },
    }),
  },
  {
    id: "dialog-header-without-layout",
    width: 400,
    node: dialog({
      isWithoutLayout: true,
      header: { ...HEADER, hasDivider: true },
    }),
  },
  ...(["inline", "block", "all"] as const).map((compensation) => ({
    id: `dialog-header-end-content-compensation-${compensation}`,
    width: 400,
    node: dialog({
      header: {
        title: "Trash folder?",
        endContent: "Help",
        endContentEdgeCompensation: compensation,
      },
    }),
  })),
  {
    id: "dialog-long-title",
    width: 400,
    node: dialog({ header: { ...HEADER, title: LONG } }),
  },
  // Modal: the frame's fill, corners and shadow over the backdrop. A
  // centered dialog's height is whole pixels, since text at a fractional top
  // rasterizes a pixel apart in the two top layers.
  {
    id: "dialog-modal",
    width: 400,
    node: dialog({ isModal: true, header: { title: "Trash folder?" } }),
  },
  {
    id: "dialog-modal-max-height",
    width: 400,
    node: dialog({
      isModal: true,
      header: { title: "Trash folder?" },
      dialog: { maxHeight: 160 },
      body: `${BODY} ${BODY} ${BODY}`,
    }),
  },
  {
    id: "dialog-modal-position",
    width: 400,
    node: dialog({
      isModal: true,
      header: { title: "Trash folder?" },
      dialog: { position: { top: 40, start: 40 } },
    }),
  },
  {
    id: "dialog-modal-fullscreen",
    width: 400,
    node: dialog({
      isModal: true,
      header: { title: "Trash folder?" },
      dialog: { variant: "fullscreen" },
    }),
  },
];
