import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { AlertDialog } from "astryx-effect/Dialog.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import type { ResizableRegion } from "astryx-effect/resizableRegion.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Section } from "astryx-effect/Section.ts";
import { Table } from "astryx-effect/Table.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Inbox as InboxSvg,
  RefreshCw as RefreshCwSvg,
  SquarePen as SquarePenSvg,
} from "lucide-static";

import {
  Action,
  ACTION,
  ActionIcon,
  actionToast,
  deletionTitle,
  deletionToast,
  THREAD_ACTIONS,
} from "./actions.ts";
import { inboxColumns, ROW_REVEAL } from "./columns.ts";
import { Composer, Draft, EMPTY_DRAFT, replyTo } from "./Composer.ts";
import { BackToInbox, ConversationPane } from "./ConversationPane.ts";
import {
  CATEGORIES,
  Category,
  CONVERSATIONS,
  conversationsIn,
  findConversation,
} from "./data.ts";

const Inbox = svg(InboxSvg);
const RefreshCw = svg(RefreshCwSvg);
const SquarePen = svg(SquarePenSvg);

const CategoryTabs = makeTabList({ value: Category });

// Every breakpoint is a width of the page's own box or its list, not of the
// window, so the page also fits in a frame.

/** Below it the pane takes the list's place. */
const SINGLE_SURFACE_BELOW = 900;
/** Below it the list's rows stack the sender over the subject. */
const STACK_ROWS_BELOW = 560;
/** Below it the list drops its tags. */
const DROP_TAGS_BELOW = 900;

const LIST_MIN_WIDTH = 300;
const PANE_MIN_WIDTH = 440;

/** The tab strip's height, so the bar in its place doesn't move the table. */
const SELECTION_BAR_HEIGHT = 37;

/** The unread dot, on the page's 16px line. */
const STATUS_WIDTH = 36;

const styles = stylex.create({
  // Focus lands here after a press removes the control pressed. It is no tab
  // stop, so it draws no ring.
  focusTarget: { outlineStyle: "none" },
  // The table's head sits on the header's line.
  tableContent: { paddingBlockStart: 0, paddingBlockEnd: 0 },
  selectionBar: {
    borderRadius: radiusVars["--radius-element"],
    opacity: { default: 1, "@starting-style": 0 },
    transform: {
      default: "translateY(0)",
      "@starting-style": `translateY(${spacingVars["--spacing-3"]})`,
    },
    transitionProperty: "opacity, transform",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
});

const PageHeading = Html.ref("TableInbox.heading", "h1");
const ConversationRow = Html.ref("TableInbox.row", "tr");

const TableInboxModel = Schema.Struct({
  category: Category,
  /** The thread the user opened. */
  chosenId: Schema.NullOr(Schema.String),
  isPaneClosed: Schema.Boolean,
  selectedKeys: Schema.Array(Schema.String),
  /** The page's and the list's widths, `null` until the browser measures them. */
  surfaceWidth: Schema.NullOr(Schema.Number),
  listWidth: Schema.NullOr(Schema.Number),
  /** The width the user gave the pane, `null` for two thirds of the page. */
  paneWidth: Schema.NullOr(Schema.Number),
  isTouch: Schema.Boolean,
  isComposerOpen: Schema.Boolean,
  draft: Draft,
  isDeletionOpen: Schema.Boolean,
  /** The conversation to delete, or `null` for the selected ones. */
  deletionId: Schema.NullOr(Schema.String),
});
type TableInboxModel = typeof TableInboxModel.Type;

const TableInboxMessage = UiSchema.TaggedEnum({
  PressedRefresh: {},
  PressedCompose: {},
  PickedCategory: { category: Category },
  PressedConversation: { id: Schema.String },
  ClosedConversation: { id: Schema.String },
  /** `id` is `null` for the selected conversations. */
  PressedAction: { action: Action, id: Schema.NullOr(Schema.String) },
  PressedReply: { id: Schema.String, isReplyAll: Schema.Boolean },
  ChangedSelection: { selectedKeys: Schema.Array(Schema.String) },
  PressedUnselectAll: {},
  ClosedDeletion: {},
  ConfirmedDeletion: {},
  ChangedDraft: { draft: Draft },
  ClosedComposer: {},
  DiscardedDraft: {},
  ResizedPane: { size: Schema.Number },
  MeasuredSurface: { width: Schema.Number },
  MeasuredList: { width: Schema.Number },
  ChangedPointer: { isTouch: Schema.Boolean },
});

const isBelow = (width: number | null, limit: number) =>
  width !== null && width < limit;

const isSingleSurface = ({ surfaceWidth }: TableInboxModel) =>
  isBelow(surfaceWidth, SINGLE_SURFACE_BELOW);

/**
 * The thread in the pane: the one chosen while its tab shows it, else the
 * first, but for a page with room for the list alone.
 */
const openConversation = (model: TableInboxModel) => {
  if (model.isPaneClosed) return undefined;
  const visible = conversationsIn(model.category);
  return (
    visible.find(({ id }) => id === model.chosenId) ??
    (isSingleSurface(model) ? undefined : visible[0])
  );
};

const paneRegion = ({
  paneWidth,
  surfaceWidth,
}: TableInboxModel): ResizableRegion => ({
  size: paneWidth ?? "66.67%",
  basis: "container",
  minSize: PANE_MIN_WIDTH,
  ...(surfaceWidth === null
    ? {}
    : { maxSize: Math.max(PANE_MIN_WIDTH, surfaceWidth - LIST_MIN_WIDTH) }),
});

export const TableInbox = Html.component({
  name: "TableInbox",
  model: TableInboxModel,
  message: TableInboxMessage,
}).make({
  init: () => ({
    category: "inbox",
    chosenId: null,
    isPaneClosed: false,
    selectedKeys: [],
    surfaceWidth: null,
    listWidth: null,
    paneWidth: null,
    isTouch: false,
    isComposerOpen: false,
    draft: EMPTY_DRAFT,
    isDeletionOpen: false,
    deletionId: null,
  }),
  update: {
    // Demo only: replace this toast with the call that refreshes the inbox.
    PressedRefresh: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: the inbox would refresh here",
          uniqueID: "refresh",
        }),
      ),
    PressedCompose: ($) => $.evolve({ isComposerOpen: true }),
    PickedCategory: ($, { category }) => $.evolve({ category: () => category }),
    PressedConversation: ($, { id }) => {
      const opened = $.evolve({ chosenId: () => id, isPaneClosed: false });
      return isSingleSurface($.model)
        ? opened.run(HtmlCommand.focus(BackToInbox, () => Component.noop))
        : opened;
    },
    ClosedConversation: ($, { id }) =>
      $.evolve({ isPaneClosed: true }).run(
        HtmlCommand.focus(ConversationRow.at(id), () => Component.noop),
      ),
    PressedAction: ($, { action, id }) =>
      action === "delete"
        ? $.evolve({ isDeletionOpen: true, deletionId: () => id })
        : // Demo only: replace this toast with the call that runs the action.
          $.send(
            ToastProvider,
            showToast(actionToast(action, findConversation(id))),
          ),
    PressedReply: ($, { id, isReplyAll }) => {
      const conversation = findConversation(id);
      return conversation === undefined
        ? $.model
        : $.evolve({
            isComposerOpen: true,
            draft: (draft) => replyTo(draft, conversation, isReplyAll),
          });
    },
    ChangedSelection: ($, { selectedKeys }) =>
      $.evolve({ selectedKeys: () => selectedKeys }),
    PressedUnselectAll: ($) =>
      $.evolve({ selectedKeys: () => [] }).run(
        HtmlCommand.focus(PageHeading, () => Component.noop),
      ),
    ClosedDeletion: ($) => $.evolve({ isDeletionOpen: false }),
    // Demo only: replace this toast with the call that deletes them.
    ConfirmedDeletion: ($) =>
      $.evolve({ isDeletionOpen: false }).send(
        ToastProvider,
        showToast(deletionToast(findConversation($.model.deletionId))),
      ),
    ChangedDraft: ($, { draft }) => $.evolve({ draft: () => draft }),
    ClosedComposer: ($) => $.evolve({ isComposerOpen: false }),
    DiscardedDraft: ($) =>
      $.evolve({ isComposerOpen: false, draft: () => EMPTY_DRAFT }),
    ResizedPane: ($, { size }) => $.evolve({ paneWidth: () => size }),
    MeasuredSurface: ($, { width }) => $.evolve({ surfaceWidth: () => width }),
    MeasuredList: ($, { width }) => $.evolve({ listWidth: () => width }),
    ChangedPointer: ($, { isTouch }) => $.evolve({ isTouch }),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(hover: none)", (isTouch) =>
      TableInboxMessage.ChangedPointer({ isTouch }),
    ),
  ],
  view: (h, model) => {
    const { category, listWidth, selectedKeys, isTouch } = model;
    const visible = conversationsIn(category);
    const open = openConversation(model);
    const isSingle = isSingleSurface(model);
    const isPaneFullWidth = isSingle && open !== undefined;
    const isStacked = isBelow(listWidth, STACK_ROWS_BELOW);
    const selectedCount = visible.filter(({ id }) =>
      selectedKeys.includes(id),
    ).length;

    const titleRow = HStack(h, {
      gap: 3,
      vAlign: "center",
      wrap: "wrap",
      padding: 4,
    }).children(
      VStack(h, { gap: 0.5, xstyle: stackItem({ size: "fill" }) }).children(
        Heading(h, { level: 1, xstyle: styles.focusTarget })
          .ref(PageHeading)
          .attr("tabindex", "-1")
          .children("Inbox"),
        Text(h, { type: "supporting" }).children(
          `${String(CONVERSATIONS.filter(({ isUnread }) => isUnread).length)} unread of ${String(CONVERSATIONS.length)} conversations`,
        ),
      ),
      Button(h, {
        label: "Refresh",
        variant: "ghost",
        icon: Icon(h, { icon: RefreshCw, size: "sm" }),
        onPress: TableInboxMessage.PressedRefresh(),
      }),
      Button(h, {
        label: "Compose",
        variant: "primary",
        icon: Icon(h, { icon: SquarePen, size: "sm" }),
        onPress: TableInboxMessage.PressedCompose(),
      }),
    );

    const tabs = VStack(h, { paddingInline: 1 })
      .key("tabs")
      .children(
        CategoryTabs(
          h,
          {
            key: "categories",
            "aria-label": "Categories",
            hasDivider: true,
            props: { value: category },
            onEmit: {
              Selected: ({ value }) =>
                TableInboxMessage.PickedCategory({ category: value }),
            },
          },
          CATEGORIES.map(({ value, label, unread }) => ({
            value,
            label,
            endContent:
              unread === 0
                ? undefined
                : Badge(h, {
                    variant: "neutral",
                    label: [
                      String(unread),
                      VisuallyHidden(h).children(" unread"),
                    ],
                  }),
          })),
        ),
      );

    // Taller than the strip it replaces, it runs up into the title's padding.
    const selectionBar = VStack(h, {
      height: SELECTION_BAR_HEIGHT,
      vAlign: "end",
      paddingBlockEnd: 0.5,
    })
      .key("selection")
      .children(
        Section(
          h,
          {
            variant: "muted",
            paddingInline: 3,
            paddingBlock: 2,
            xstyle: styles.selectionBar,
          },
          HStack(h, { gap: 3, vAlign: "center", minHeight: 28 }).children(
            HStack(h, {
              gap: 1,
              vAlign: "center",
              xstyle: stackItem({ size: "fill" }),
            }).children(
              THREAD_ACTIONS.map((action) =>
                Button(h, {
                  label: ACTION[action].label,
                  variant: "ghost",
                  size: "sm",
                  icon: ActionIcon(h, action),
                  onPress: TableInboxMessage.PressedAction({
                    action,
                    id: null,
                  }),
                }),
              ),
            ),
            HStack(h, { gap: 3, vAlign: "center" }).children(
              Text(h).children(
                `${String(selectedCount)} ${selectedCount === 1 ? "conversation" : "conversations"} selected`,
              ),
              Text(h, { type: "supporting", color: "secondary" })
                .attr("aria-hidden", "true")
                .children("•"),
              Button(h, {
                label: "Unselect All",
                variant: "ghost",
                size: "sm",
                onPress: TableInboxMessage.PressedUnselectAll(),
              }),
            ),
          ),
        ),
      );

    const list =
      visible.length === 0
        ? VStack(h, { padding: 6 }).children(
            EmptyState(h, {
              title: "Nothing here",
              description: "No conversations in this category.",
              icon: Icon(h, { icon: Inbox, size: "lg" }),
              actions: Button(h, {
                label: "Go to Inbox",
                variant: "secondary",
                onPress: TableInboxMessage.PickedCategory({
                  category: "inbox",
                }),
              }),
            }),
          )
        : Table(h, {
            key: "conversations",
            "aria-label": "Conversations",
            data: visible,
            idKey: "id",
            columns: inboxColumns(h, {
              isStacked,
              hasTags: !isBelow(listWidth, DROP_TAGS_BELOW),
              isTouch,
              onAction: (action, { id }) =>
                TableInboxMessage.PressedAction({ action, id }),
            }),
            density: "balanced",
            dividers: "none",
            hasHover: true,
            textOverflow: "truncate",
            getRowRef: ({ id }) => ConversationRow.at(id),
            getRowXstyle: () => ROW_REVEAL,
            rowPress: {
              currentKey: open?.id,
              onRowPress: ({ id }) =>
                TableInboxMessage.PressedConversation({ id }),
            },
            rowStatus: {
              width: STATUS_WIDTH,
              getStatus: ({ isUnread }) =>
                isUnread ? { color: "accent", label: "Unread" } : null,
            },
            selection: isStacked
              ? undefined
              : {
                  selectedKeys,
                  onSelectionChange: (keys) =>
                    TableInboxMessage.ChangedSelection({ selectedKeys: keys }),
                  getRowLabel: ({ sender }) => `conversation from ${sender}`,
                  hasRowHighlight: false,
                },
          });

    const pane =
      open &&
      ConversationPane(h, {
        conversation: open,
        isFullWidth: isSingle,
        onClose: TableInboxMessage.ClosedConversation({ id: open.id }),
        onAction: (action) =>
          TableInboxMessage.PressedAction({ action, id: open.id }),
        onReply: (isReplyAll) =>
          TableInboxMessage.PressedReply({ id: open.id, isReplyAll }),
      });
    const resizable = paneRegion(model);
    const deletion = findConversation(model.deletionId);

    return Layout(h, {
      height: "fill",
      header: LayoutHeader(
        h,
        // Elsewhere the tab strip draws the line.
        { hasDivider: isPaneFullWidth, padding: 0 },
        VStack(h).children(
          titleRow,
          !isPaneFullWidth &&
            (selectedCount > 0 && !isStacked ? selectionBar : tabs),
        ),
      ),
      content: LayoutContent(h, {
        role: "main",
        padding: 4,
        xstyle: !isPaneFullWidth && visible.length > 0 && styles.tableContent,
      })
        .onMount(
          HtmlMount.Size().pipe(
            Mount.map(({ width }) => TableInboxMessage.MeasuredList({ width })),
          ),
        )
        .children(
          isPaneFullWidth ? pane : list,
          Composer(h, {
            props: { isOpen: model.isComposerOpen, draft: model.draft },
            onEmit: {
              Changed: ({ draft }) => TableInboxMessage.ChangedDraft({ draft }),
              Closed: () => TableInboxMessage.ClosedComposer(),
              Discarded: () => TableInboxMessage.DiscardedDraft(),
            },
          }),
          AlertDialog(
            h,
            {
              props: { open: model.isDeletionOpen },
              onEmit: {
                RequestedOpen: () => undefined,
                RequestedClose: () => TableInboxMessage.ClosedDeletion(),
                Settled: () => undefined,
              },
            },
            (dialog) =>
              Layout(h, {
                content: LayoutContent(h).children(
                  dialog
                    .title(Heading(h, { level: 2 }))
                    .children(deletionTitle(deletion)),
                  dialog
                    .description(
                      Text(h, { as: "p", type: "body", color: "secondary" }),
                    )
                    .children("This demo won't delete anything."),
                ),
                footer: LayoutFooter(
                  h,
                  {},
                  HStack(h, { gap: 2, hAlign: "end" }).children(
                    Button(h, {
                      label: "Cancel",
                      variant: "ghost",
                      element: dialog.close(h.button),
                    }),
                    Button(h, {
                      label: "Delete",
                      variant: "destructive",
                      onPress: TableInboxMessage.ConfirmedDeletion(),
                    }),
                  ),
                ),
              }),
          ),
        ),
      end:
        isSingle || pane === undefined
          ? undefined
          : [
              ResizeHandle(h, {
                resizable,
                direction: "horizontal",
                isReversed: true,
                hasDivider: true,
                pillPlacement: "end",
                label: "Resize conversation pane",
                onEmit: {
                  Resized: ({ size }) =>
                    TableInboxMessage.ResizedPane({ size }),
                  Committed: () => undefined,
                  Toggled: () => undefined,
                },
              }),
              LayoutPanel(h, {
                resizable,
                padding: 0,
                role: "complementary",
                label: "Conversation",
              }).children(pane),
            ],
    }).onMount(
      HtmlMount.Size().pipe(
        Mount.map(({ width }) => TableInboxMessage.MeasuredSurface({ width })),
      ),
    );
  },
});
