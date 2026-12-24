import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import {
  pixel,
  proportional,
  sortTableData,
  Table,
  type TableColumn,
  type TableSortComparator,
} from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";
import { Download as DownloadSvg } from "lucide-static";

const Download = svg(DownloadSvg);

type LineCategory = "design" | "development" | "content" | "project";

/** Hourly lines vary with the time booked; fixed-fee lines were agreed up front. */
type BillingBasis = "hourly" | "fixed";

interface LineItem {
  readonly id: string;
  readonly description: string;
  readonly category: LineCategory;
  readonly basis: BillingBasis;
  /** Hours on an hourly line, units on a fixed-fee one. */
  readonly quantity: number;
  /** Integer cents: dollars are a formatting concern. */
  readonly unitPriceCents: number;
}

interface InvoiceRow extends LineItem {
  readonly amountCents: number;
}

const CATEGORY_LABEL: Record<LineCategory, string> = {
  design: "Design",
  development: "Development",
  content: "Content",
  project: "Project management",
};

const LINE_ITEMS: readonly LineItem[] = [
  {
    id: "li-01",
    description: "Discovery workshop",
    category: "design",
    basis: "fixed",
    quantity: 1,
    unitPriceCents: 240_000,
  },
  {
    id: "li-02",
    description: "Stakeholder interviews",
    category: "design",
    basis: "hourly",
    quantity: 12,
    unitPriceCents: 14_500,
  },
  {
    id: "li-03",
    description: "User research synthesis",
    category: "design",
    basis: "hourly",
    quantity: 18,
    unitPriceCents: 14_500,
  },
  {
    id: "li-04",
    description: "Wireframes — key templates",
    category: "design",
    basis: "hourly",
    quantity: 34,
    unitPriceCents: 14_500,
  },
  {
    id: "li-05",
    description: "Visual design system",
    category: "design",
    basis: "fixed",
    quantity: 1,
    unitPriceCents: 680_000,
  },
  {
    id: "li-06",
    description: "Page designs — 14 templates",
    category: "design",
    basis: "hourly",
    quantity: 62,
    unitPriceCents: 14_500,
  },
  {
    id: "li-07",
    description: "Prototype & usability testing",
    category: "design",
    basis: "hourly",
    quantity: 22,
    unitPriceCents: 14_500,
  },
  {
    id: "li-08",
    description: "Frontend build — component library",
    category: "development",
    basis: "hourly",
    quantity: 88,
    unitPriceCents: 16_500,
  },
  {
    id: "li-09",
    description: "Frontend build — page templates",
    category: "development",
    basis: "hourly",
    quantity: 104,
    unitPriceCents: 16_500,
  },
  {
    id: "li-10",
    description: "CMS setup & content modelling",
    category: "development",
    basis: "hourly",
    quantity: 40,
    unitPriceCents: 16_500,
  },
  {
    id: "li-11",
    description: "Search & filtering integration",
    category: "development",
    basis: "hourly",
    quantity: 26,
    unitPriceCents: 16_500,
  },
  {
    id: "li-12",
    description: "Analytics & tag manager setup",
    category: "development",
    basis: "hourly",
    quantity: 10,
    unitPriceCents: 16_500,
  },
  {
    id: "li-13",
    description: "Accessibility audit & remediation",
    category: "development",
    basis: "fixed",
    quantity: 1,
    unitPriceCents: 320_000,
  },
  {
    id: "li-14",
    description: "Cross-browser QA",
    category: "development",
    basis: "hourly",
    quantity: 24,
    unitPriceCents: 13_500,
  },
  {
    id: "li-15",
    description: "Copywriting — 14 pages",
    category: "content",
    basis: "hourly",
    quantity: 36,
    unitPriceCents: 12_500,
  },
  {
    id: "li-16",
    description: "Content migration",
    category: "content",
    basis: "hourly",
    quantity: 28,
    unitPriceCents: 9500,
  },
  {
    id: "li-17",
    description: "Stock photography licences",
    category: "content",
    basis: "fixed",
    quantity: 24,
    unitPriceCents: 1800,
  },
  {
    id: "li-18",
    description: "Project management — 12 weeks",
    category: "project",
    basis: "fixed",
    quantity: 12,
    unitPriceCents: 85_000,
  },
  {
    id: "li-19",
    description: "Training & handover session",
    category: "project",
    basis: "fixed",
    quantity: 2,
    unitPriceCents: 120_000,
  },
];

const ROWS: readonly InvoiceRow[] = LINE_ITEMS.map((item) => ({
  ...item,
  amountCents: item.quantity * item.unitPriceCents,
}));

/** Invoice-wide, so a line's share does not move when the view is filtered. */
const INVOICE_SUBTOTAL_CENTS = ROWS.reduce(
  (sum, item) => sum + item.amountCents,
  0,
);

const Basis = Schema.Literals(["all", "hourly"]);
type Basis = typeof Basis.Type;

const BasisControl = makeSegmentedControl({ value: Basis });

const BASIS_FILTERS: readonly { value: Basis; label: string }[] = [
  { value: "all", label: "All lines" },
  { value: "hourly", label: "Hourly" },
];

const TAX_RATE = 0.0875;

const INVOICE_DETAILS = [
  { label: "Billed to", children: "Brightwater Coffee Co." },
  { label: "Project", children: "Website redesign" },
  { label: "Issue date", children: "Mar 31, 2026" },
  { label: "Due date", children: "Apr 30, 2026" },
  { label: "Payment terms", children: "Net 30" },
  { label: "Purchase order", children: "PO-4471" },
];

/** Matches the Amount column, so the totals land under it. */
const AMOUNT_COLUMN_WIDTH = 132;

// Pinned locale so the output is the same everywhere.
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const decimal = new Intl.NumberFormat("en-US");

const formatCents = (cents: number) => currency.format(cents / 100);

/**
 * `unitPrice` and `amount` name no field, and labels sort wrong (`$980.00`
 * after `$1,240.00`), so every column compares its value.
 */
const COMPARATORS: Readonly<Record<string, TableSortComparator<InvoiceRow>>> = {
  description: (a, b) => a.description.localeCompare(b.description),
  category: (a, b) =>
    CATEGORY_LABEL[a.category].localeCompare(CATEGORY_LABEL[b.category]),
  quantity: (a, b) => a.quantity - b.quantity,
  unitPrice: (a, b) => a.unitPriceCents - b.unitPriceCents,
  amount: (a, b) => a.amountCents - b.amountCents,
};

const SortEntry = Schema.Struct({
  sortKey: Schema.String,
  direction: Schema.Literals(["ascending", "descending"]),
});

const TablePageMessage = UiSchema.TaggedEnum({
  ChangedSort: { sort: Schema.Array(SortEntry) },
  ChangedQuery: { value: Schema.String },
  PickedBasis: { value: Basis },
  PressedClearFilters: {},
  PressedDownload: {},
  OpenedDetails: { id: Schema.String },
  ClosedDetails: { id: Schema.String },
  PressedDispute: { id: Schema.String, description: Schema.String },
});

const styles = stylex.create({
  // The table bleeds by the container's inline padding and its outer cells
  // pad it back, at least spacing-2: bleeding by exactly that much puts the
  // cell text on the content line, where Astryx's flush-edges plugin puts it.
  flush: {
    "--container-padding-inline-start": spacingVars["--spacing-2"],
    "--container-padding-inline-end": spacingVars["--spacing-2"],
  },
  // The description is the row's hover-card trigger: a bare button.
  trigger: {
    appearance: "none",
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
    margin: 0,
    font: "inherit",
    color: "inherit",
    textAlign: "start",
    cursor: "default",
    maxWidth: "100%",
    minWidth: 0,
  },
});

const Figure = <M>(
  h: Html.H<M>,
  value: string,
  weight?: "normal" | "semibold",
) => Text(h, { hasTabularNumbers: true, weight }).children(value);

const TotalRow = <M>(
  h: Html.H<M>,
  props: {
    readonly label: string;
    readonly value: string;
    readonly emphasis?: "muted" | "strong";
  },
) => {
  const weight = props.emphasis === "strong" ? "semibold" : "normal";
  return HStack(h, { gap: 6, hAlign: "end", vAlign: "center" }).children(
    Text(h, {
      weight,
      color: props.emphasis === "muted" ? "secondary" : "primary",
    }).children(props.label),
    VStack(h, { width: AMOUNT_COLUMN_WIDTH }).children(
      Text(h, {
        justify: "end",
        display: "block",
        hasTabularNumbers: true,
        weight,
      }).children(props.value),
    ),
  );
};

const SearchBox = Html.ref("TablePageSearch", "input");

export const TablePage = Html.component({
  name: "TablePage",
  model: Schema.Struct({
    query: Schema.String,
    basis: Basis,
    sort: Schema.Array(SortEntry),
    /** The row whose detail card shows. */
    detailsFor: Schema.NullOr(Schema.String),
  }),
  message: TablePageMessage,
}).make({
  init: () => ({
    query: "",
    basis: "all" as const,
    sort: [],
    detailsFor: null,
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedQuery": {
        return $.evolve({ query: () => message.value });
      }
      case "ChangedSort": {
        return $.evolve({ sort: () => message.sort });
      }
      case "PickedBasis": {
        return $.evolve({ basis: () => message.value });
      }
      case "PressedClearFilters": {
        return $.evolve({ query: () => "", basis: () => "all" as const }).run(
          HtmlCommand.Focus.make({ ref: SearchBox }).pipe(Command.asNoop),
        );
      }
      case "OpenedDetails": {
        return $.evolve({ detailsFor: () => message.id });
      }
      case "ClosedDetails": {
        return $.evolve({
          detailsFor: (id) => (id === message.id ? null : id),
        });
      }
      case "PressedDownload": {
        // Demo only: replace this toast with the call that performs the action.
        return $.send(
          ToastProvider,
          showToast({
            body: "Demo: the invoice PDF would download here",
            uniqueID: "download-pdf",
          }),
        );
      }
      case "PressedDispute": {
        // Demo only: replace this toast with the call that performs the action.
        return $.send(
          ToastProvider,
          showToast({
            body: `Demo: a dispute for ${message.description} would open here`,
            uniqueID: `dispute-${message.id}`,
          }),
        );
      }
    }
  },
  view: (h, model) => {
    // One narrowed array: the body and every figure under it read it.
    const term = model.query.trim().toLowerCase();
    const visible = ROWS.filter(
      (item) =>
        (model.basis === "all" || item.basis === model.basis) &&
        item.description.toLowerCase().includes(term),
    );
    const subtotalCents = visible.reduce(
      (sum, item) => sum + item.amountCents,
      0,
    );
    const taxCents = Math.round(subtotalCents * TAX_RATE);
    const totalCents = subtotalCents + taxCents;
    // Filter presence, not row count: a filter matching every line is still a view.
    const isFiltered = term !== "" || model.basis !== "all";

    const details = (item: InvoiceRow) => {
      const share = (item.amountCents / INVOICE_SUBTOTAL_CENTS) * 100;
      return VStack(h, { gap: 3 }).children(
        Heading(h, { level: 3, accessibilityLevel: 2 }).children(
          item.description,
        ),
        MetadataList(h, { label: { position: "start" } }, [
          { label: "Category", children: CATEGORY_LABEL[item.category] },
          {
            label: "Billing",
            children: item.basis === "hourly" ? "Hourly" : "Fixed fee",
          },
          {
            label: "Calculation",
            children: `${decimal.format(item.quantity)} × ${formatCents(item.unitPriceCents)}`,
          },
          { label: "Amount", children: formatCents(item.amountCents) },
          { label: "Share of invoice", children: `${share.toFixed(1)}%` },
        ]),
        Button(h, {
          label: "Dispute this line",
          variant: "secondary",
          width: "100%",
          onPress: TablePageMessage.PressedDispute({
            id: item.id,
            description: item.description,
          }),
        }),
      );
    };

    const columns: readonly TableColumn<
      InvoiceRow,
      typeof TablePageMessage.Type
    >[] = [
      {
        key: "description",
        header: "Description",
        sortable: true,
        width: proportional(3),
        renderCell: (item) =>
          Popover(h, {
            key: item.id,
            label: `${item.description} details`,
            width: 280,
            content: details(item),
            props: { open: model.detailsFor === item.id },
            onEmit: {
              RequestedOpen: () =>
                TablePageMessage.OpenedDetails({ id: item.id }),
              RequestedClose: () =>
                TablePageMessage.ClosedDetails({ id: item.id }),
              Settled: () => undefined,
            },
            view: (popover) =>
              popover
                .trigger({
                  element: h.button.attr("type", "button"),
                  openOnHover: true,
                  closeDelay: 150,
                })
                .class(stylex.props(styles.trigger).className ?? "")
                .children(Text(h, { maxLines: 1 }).children(item.description)),
          }),
      },
      {
        key: "category",
        header: "Category",
        sortable: true,
        width: pixel(160),
        renderCell: (item) =>
          Text(h, { color: "secondary", maxLines: 1 }).children(
            CATEGORY_LABEL[item.category],
          ),
      },
      {
        key: "quantity",
        header: "Qty",
        sortable: true,
        width: pixel(80),
        align: "end",
        renderCell: (item) => Figure(h, decimal.format(item.quantity)),
      },
      {
        key: "unitPrice",
        header: "Rate",
        sortable: true,
        width: pixel(120),
        align: "end",
        renderCell: (item) => Figure(h, formatCents(item.unitPriceCents)),
      },
      {
        key: "amount",
        header: "Amount",
        sortable: true,
        width: pixel(AMOUNT_COLUMN_WIDTH),
        align: "end",
        renderCell: (item) => Figure(h, formatCents(item.amountCents)),
      },
    ];

    return Layout(h, {
      height: "fill",
      content: LayoutContent(h, { role: "main", padding: 0 }).children(
        VStack(h, { padding: 4, gap: 8 }).children(
          // The masthead scrolls with the page: a document's title is not chrome.
          VStack(h, { gap: 6, paddingBlockEnd: 4 }).children(
            HStack(h, {
              gap: 3,
              vAlign: "center",
              hAlign: "between",
              wrap: "wrap",
            }).children(
              Heading(h, { level: 1 }).children("Invoice INV-2043"),
              Button(h, {
                label: "Download PDF",
                variant: "secondary",
                icon: Icon(h, { icon: Download, size: "sm" }),
                onPress: TablePageMessage.PressedDownload(),
              }),
            ),
            MetadataList(
              h,
              {
                columns: "multi",
                orientation: "vertical",
                label: { position: "top" },
              },
              INVOICE_DETAILS,
            ),
          ),
          // Scope first, then search: the segments narrow what the box searches.
          HStack(h, {
            gap: 3,
            vAlign: "center",
            hAlign: "between",
            wrap: "wrap",
          }).children(
            BasisControl(
              h,
              {
                label: "Filter by billing basis",
                props: { value: model.basis },
                onEmit: {
                  Picked: ({ value }) =>
                    TablePageMessage.PickedBasis({ value }),
                },
              },
              BASIS_FILTERS,
            ),
            VStack(h, { width: 300 }).children(
              TextInput(h, {
                label: "Search line items",
                isLabelHidden: true,
                placeholder: "Search…",
                element: h.input.ref(SearchBox),
                props: { value: model.query },
                onUpdate: ({ value }) =>
                  TablePageMessage.ChangedQuery({ value }),
              }),
            ),
          ),
          VStack(h, { gap: 6 }).children(
            visible.length === 0
              ? EmptyState(h, {
                  title: "No matching line items",
                  description:
                    "No line on this invoice matches the current filters.",
                  actions: Button(h, {
                    label: "Clear filters",
                    variant: "secondary",
                    onPress: TablePageMessage.PressedClearFilters(),
                  }),
                })
              : VStack(h, { gap: 4 }).children(
                  h.div
                    .class(stylex.props(styles.flush).className ?? "")
                    .children(
                      Table(h, {
                        // Sorted after narrowing, so no sorted-but-unfiltered array exists.
                        data: sortTableData(visible, model.sort, COMPARATORS),
                        sort: model.sort,
                        onSortChange: (sort) =>
                          TablePageMessage.ChangedSort({ sort }),
                        columns,
                        idKey: "id",
                        density: "balanced",
                        dividers: "none",
                        hasHover: true,
                        textOverflow: "truncate",
                        "aria-label": "Line items",
                      }),
                    ),
                  VStack(h, { gap: 3 }).children(
                    Divider(h, {}),
                    TotalRow(h, {
                      label: "Subtotal",
                      value: formatCents(subtotalCents),
                    }),
                    TotalRow(h, {
                      label: "Tax (8.75%)",
                      value: formatCents(taxCents),
                      emphasis: "muted",
                    }),
                    Divider(h, {}),
                    TotalRow(h, {
                      label: "Total due",
                      value: formatCents(totalCents),
                      emphasis: "strong",
                    }),
                    Divider(h, {}),
                  ),
                ),
            // Drawn on a filter change, not hidden at first paint, so the alert announces.
            visible.length > 0 && isFiltered
              ? Banner(h, {
                  status: "warning",
                  role: "alert",
                  title: "Filtered view — these totals are partial",
                  description: `Showing ${String(visible.length)} of ${String(ROWS.length)} lines. The subtotal, tax, and total due above cover only the lines currently visible.`,
                  endContent: Button(h, {
                    label: "Clear all filters",
                    variant: "secondary",
                    onPress: TablePageMessage.PressedClearFilters(),
                  }),
                })
              : null,
          ),
        ),
      ),
    });
  },
});
