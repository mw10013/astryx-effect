import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { currency } from "astryx-effect/chartFormat.ts";
import { area, referenceLine } from "astryx-effect/chartMarks.ts";
import { Collapsible } from "astryx-effect/Collapsible.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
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
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ArrowLeftRight as ArrowLeftRightSvg,
  ChartLine as ChartLineSvg,
  CreditCard as CreditCardSvg,
  Landmark as LandmarkSvg,
} from "lucide-static";

const GroupId = Schema.Literals(["bank", "cards", "processors", "investments"]);
type GroupId = typeof GroupId.Type;

const GROUP_ICON: Record<GroupId, Glyph> = {
  bank: svg(LandmarkSvg),
  cards: svg(CreditCardSvg),
  processors: svg(ArrowLeftRightSvg),
  investments: svg(ChartLineSvg),
};

interface Account {
  readonly id: string;
  readonly name: string;
  /** The daily drift its history follows, as a fraction. */
  readonly trend: number;
}

interface BankAccount extends Account {
  readonly institution: string;
  readonly mask: string;
  readonly kind: "Checking" | "Savings" | "Money market";
  readonly availableCents: number;
}

const BANK_ACCOUNTS: readonly BankAccount[] = [
  {
    id: "bank-1",
    name: "Operating",
    institution: "First Meridian Bank",
    mask: "••4417",
    kind: "Checking",
    availableCents: 84_215_600,
    trend: 0.00022,
  },
  {
    id: "bank-2",
    name: "Payroll",
    institution: "First Meridian Bank",
    mask: "••8830",
    kind: "Checking",
    availableCents: 21_940_800,
    trend: 0.00004,
  },
  {
    id: "bank-3",
    name: "Tax reserve",
    institution: "Harborline Credit Union",
    mask: "••1265",
    kind: "Savings",
    availableCents: 47_500_000,
    trend: 0.00009,
  },
  {
    id: "bank-4",
    name: "Treasury sweep",
    institution: "Northgate Financial",
    mask: "••7702",
    kind: "Money market",
    availableCents: 132_800_000,
    trend: 0.00033,
  },
];

interface CreditCard extends Account {
  readonly issuer: string;
  readonly mask: string;
  readonly balanceCents: number;
  readonly limitCents: number;
}

const CREDIT_CARDS: readonly CreditCard[] = [
  {
    id: "card-1",
    name: "Corporate — Engineering",
    issuer: "Meridian Business Card",
    mask: "••2041",
    balanceCents: 4_182_300,
    limitCents: 15_000_000,
    trend: 0.00042,
  },
  {
    id: "card-2",
    name: "Corporate — Travel",
    issuer: "Meridian Business Card",
    mask: "••6688",
    balanceCents: 9_640_500,
    limitCents: 12_000_000,
    trend: 0.00071,
  },
  {
    id: "card-3",
    name: "Vendor payments",
    issuer: "Northgate Commercial",
    mask: "••3319",
    balanceCents: 1_205_000,
    limitCents: 25_000_000,
    trend: -0.00018,
  },
];

interface Processor extends Account {
  readonly merchantId: string;
  readonly pendingPayoutCents: number;
  readonly feesMtdCents: number;
}

const PROCESSORS: readonly Processor[] = [
  {
    id: "proc-1",
    name: "Stripe",
    merchantId: "acct_1Qf82LmR",
    pendingPayoutCents: 18_442_900,
    feesMtdCents: 612_400,
    trend: 0.00058,
  },
  {
    id: "proc-2",
    name: "PayPal Commerce",
    merchantId: "MRC-88214-XT",
    pendingPayoutCents: 3_218_650,
    feesMtdCents: 148_900,
    trend: -0.00024,
  },
  {
    id: "proc-3",
    name: "Adyen",
    merchantId: "AD-NORTHWIND-01",
    pendingPayoutCents: 7_905_100,
    feesMtdCents: 233_050,
    trend: 0.00031,
  },
];

interface Investment extends Account {
  readonly custodian: string;
  readonly marketValueCents: number;
  readonly costBasisCents: number;
}

const INVESTMENTS: readonly Investment[] = [
  {
    id: "inv-1",
    name: "Short-duration treasuries",
    custodian: "Northgate Asset Management",
    marketValueCents: 245_180_000,
    costBasisCents: 240_000_000,
    trend: 0.00012,
  },
  {
    id: "inv-2",
    name: "Corporate bond ladder",
    custodian: "Northgate Asset Management",
    marketValueCents: 98_420_000,
    costBasisCents: 100_000_000,
    trend: -0.00006,
  },
  {
    id: "inv-3",
    name: "Money market fund",
    custodian: "Harborline Capital",
    marketValueCents: 61_050_000,
    costBasisCents: 61_000_000,
    trend: 0.00003,
  },
];

const ROW_IDS = [
  ...BANK_ACCOUNTS,
  ...CREDIT_CARDS,
  ...PROCESSORS,
  ...INVESTMENTS,
].map(({ id }) => id);

const sum = <T>(rows: readonly T[], pick: (row: T) => number) =>
  rows.reduce((total, row) => total + pick(row), 0);

const TOTALS = {
  bank: sum(BANK_ACCOUNTS, (account) => account.availableCents),
  cards: sum(CREDIT_CARDS, (card) => card.balanceCents),
  processors: sum(PROCESSORS, (processor) => processor.pendingPayoutCents),
  investments: sum(INVESTMENTS, (account) => account.marketValueCents),
};

/** Card balances are owed, so they come off the total. */
const NET_CENTS =
  TOTALS.bank + TOTALS.processors + TOTALS.investments - TOTALS.cards;

// One locale on the server and in every browser, so both draw the same text.
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const money = (cents: number) => dollars.format(cents / 100);

const percentFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const Range = Schema.Literals(["1W", "1M", "3M", "YTD", "1Y"]);
type Range = typeof Range.Type;

const RANGE_DAYS: Record<Range, number> = {
  "1W": 7,
  "1M": 30,
  "3M": 90,
  // The days from January 1 to `TODAY`.
  YTD: 273,
  "1Y": 365,
};

const RangeControl = makeSegmentedControl({ value: Range });

/** Fixed, so the server and every browser draw the same dates. */
const TODAY = Date.UTC(2025, 8, 30);
const DAY_MS = 86_400_000;

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const seedOf = (id: string) => {
  let hash = 2_166_136_261;
  for (const char of id)
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16_777_619);
  return hash >>> 0 || 1;
};

/**
 * A year of daily cents for each account, walked back from its figure today,
 * so the last point is the number in its row.
 */
const historyOf = <T extends Account>(
  rows: readonly T[],
  pick: (row: T) => number,
  volatility: number,
): readonly (readonly [string, readonly number[]])[] =>
  rows.map((row) => {
    let state = seedOf(row.id);
    const random = () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return ((state >>> 0) % 10_000) / 10_000 - 0.5;
    };
    let value = pick(row);
    const series = [value];
    while (series.length < RANGE_DAYS["1Y"]) {
      value /= 1 + row.trend + random() * volatility;
      series.push(Math.max(1, Math.round(value)));
    }
    return [row.id, series.toReversed()];
  });

const HISTORY = new Map([
  ...historyOf(BANK_ACCOUNTS, (account) => account.availableCents, 0.014),
  ...historyOf(CREDIT_CARDS, (card) => card.balanceCents, 0.016),
  ...historyOf(PROCESSORS, (processor) => processor.pendingPayoutCents, 0.04),
  ...historyOf(INVESTMENTS, (account) => account.marketValueCents, 0.008),
]);

const windowOf = (id: string, range: Range) =>
  (HISTORY.get(id) ?? []).slice(-RANGE_DAYS[range]);

const changeOf = (id: string, range: Range) => {
  const points = windowOf(id, range);
  const start = points[0] ?? 0;
  const end = points.at(-1) ?? 0;
  return start === 0 ? 0 : ((end - start) / start) * 100;
};

const SortState = Schema.Array(
  Schema.Struct({
    sortKey: Schema.String,
    direction: Schema.Literals(["ascending", "descending"]),
  }),
);

const TableCollapsibleMessage = UiSchema.TaggedEnum({
  ToggledGroup: { group: GroupId },
  ToggledRows: { ids: Schema.Array(Schema.String) },
  PressedToggleAll: {},
  PickedRange: { range: Range },
  Sorted: { group: GroupId, sort: SortState },
  /** The day pointed at in one of the group's charts. */
  PointedAt: {
    group: GroupId,
    row: Schema.String,
    day: Schema.NullOr(Schema.Int),
  },
  Resized: { width: Schema.Number },
});
type Message = typeof TableCollapsibleMessage.Type;

// Below this the widest table's fixed columns leave its names no room.
const COMPACT_BELOW = 720;

const styles = stylex.create({
  page: { backgroundColor: colorVars["--color-background-body"] },
  tile: {
    display: "grid",
    placeItems: "center",
    width: 24,
    height: 24,
    flexShrink: 0,
    borderRadius: radiusVars["--radius-inner"],
    backgroundColor: colorVars["--color-background-muted"],
  },
  count: { flexShrink: 0 },
  good: { color: colorVars["--color-text-green"] },
  bad: { color: colorVars["--color-text-red"] },
});

type Column<T> = TableColumn<T, Message>;

const figure = (h: Html.H<Message>, cents: number) =>
  Text(h, { hasTabularNumbers: true }).children(money(cents));

const nameColumn = <T extends Account>(
  h: Html.H<Message>,
  header: string,
  detail: (row: T) => string,
): Column<T> => ({
  key: "name",
  header,
  sortable: true,
  width: proportional(2),
  renderCell: (row) =>
    VStack(h, { gap: 0 }).children(
      Text(h).children(row.name),
      Text(h, { type: "supporting" }).children(detail(row)),
    ),
});

const moneyColumn = <T extends Account>(
  h: Html.H<Message>,
  key: string,
  header: string,
  cents: (row: T) => number,
): Column<T> => ({
  key,
  header,
  sortable: true,
  width: pixel(150),
  align: "end",
  renderCell: (row) => figure(h, cents(row)),
});

/** A change's direction, and whether it is good: a balance owed is not. */
const changeLook = (id: string, range: Range, isLiability: boolean) => {
  const percent = changeOf(id, range);
  const isUp = percent >= 0;
  return {
    isUp,
    isGood: isUp !== isLiability,
    text: `${percentFormat.format(Math.abs(percent))}%`,
  };
};

const changeColumn = <T extends Account>(
  h: Html.H<Message>,
  range: Range,
  isLiability: boolean,
): Column<T> => ({
  key: "change",
  header: "Change",
  sortable: true,
  width: pixel(110),
  align: "end",
  renderCell: (row) => {
    const { isUp, isGood, text } = changeLook(row.id, range, isLiability);
    return HStack(h, { hAlign: "end" }).children(
      Token(h, {
        size: "sm",
        color: isGood ? "green" : "red",
        label: `${isUp ? "+" : "−"}${text}`,
      }),
    );
  },
});

interface Headline {
  readonly key: string;
  readonly header: string;
}

/** The phone's second column: the group's figure, its change beneath. */
const compactColumn = <T extends Account>(
  h: Html.H<Message>,
  range: Range,
  isLiability: boolean,
  { key, header }: Headline,
  cents: (row: T) => number,
): Column<T> => ({
  ...moneyColumn(h, key, header, cents),
  renderCell: (row) => {
    const { isUp, isGood, text } = changeLook(row.id, range, isLiability);
    return VStack(h, { gap: 0, hAlign: "end" }).children(
      figure(h, cents(row)),
      HStack(h, {
        gap: 0.5,
        vAlign: "center",
        xstyle: isGood ? styles.good : styles.bad,
      }).children(
        Icon(h, {
          icon: isUp ? "arrowUp" : "arrowDown",
          size: "xsm",
          color: "inherit",
          label: isUp ? "Up" : "Down",
        }),
        Text(h, { type: "supporting", color: "inherit" }).children(text),
      ),
    );
  },
});

const utilizationOf = (card: CreditCard) => card.balanceCents / card.limitCents;

const utilization = (h: Html.H<Message>, card: CreditCard) => {
  const percent = Math.round(utilizationOf(card) * 100);
  return HStack(h, { gap: 2, vAlign: "center" }).children(
    VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
      ProgressBar(h, {
        key: `utilization-${card.id}`,
        label: `${card.name} utilization`,
        isLabelHidden: true,
        variant: "neutral",
        props: { value: percent },
      }),
    ),
    Text(h, { hasTabularNumbers: true }).children(`${String(percent)}%`),
  );
};

/** One group: the figure it is headed by, its columns and how they sort. */
interface Group<T extends Account> {
  readonly id: GroupId;
  readonly title: string;
  readonly summaryLabel: string;
  readonly rows: readonly T[];
  readonly cents: (row: T) => number;
  readonly name: Column<T>;
  readonly headline: Headline;
  readonly middle: readonly Column<T>[];
  readonly comparators: Readonly<Record<string, TableSortComparator<T>>>;
  /** The figure is money owed, so a rise is bad. */
  readonly isLiability?: boolean;
}

const byName = (a: Account, b: Account) => a.name.localeCompare(b.name, "en");

/** Every group and every row's chart, the page's own idea of all open. */
const isEverythingOpen = (model: {
  readonly openGroups: readonly GroupId[];
  readonly openRows: readonly string[];
}) =>
  model.openGroups.length === GroupId.literals.length &&
  model.openRows.length === ROW_IDS.length;

export const TableCollapsible = Html.component({
  name: "TableCollapsible",
  model: Schema.Struct({
    openGroups: Schema.Array(GroupId),
    openRows: Schema.Array(Schema.String),
    range: Range,
    sorts: Schema.Struct({
      bank: SortState,
      cards: SortState,
      processors: SortState,
      investments: SortState,
    }),
    pointed: Schema.NullOr(
      Schema.Struct({ group: GroupId, row: Schema.String, day: Schema.Int }),
    ),
    /** The content's width, `null` until the browser measures it. */
    width: Schema.NullOr(Schema.Number),
  }),
  message: TableCollapsibleMessage,
  restore: false,
}).make({
  init: () => ({
    openGroups: GroupId.literals,
    openRows: [],
    range: "YTD",
    sorts: { bank: [], cards: [], processors: [], investments: [] },
    pointed: null,
    width: null,
  }),
  update: {
    ToggledGroup: ($, { group }) =>
      $.evolve({
        openGroups: (open) =>
          open.includes(group)
            ? open.filter((other) => other !== group)
            : [...open, group],
        pointed: () => null,
      }),
    ToggledRows: ($, { ids }) =>
      $.evolve({
        openRows: () => ids,
        // A chart that closes under the pointer never says the pointer left.
        pointed: (pointed) =>
          pointed !== null && ids.includes(pointed.row) ? pointed : null,
      }),
    PressedToggleAll: ($) => {
      const isAllOpen = isEverythingOpen($.model);
      return $.evolve({
        openGroups: () => (isAllOpen ? [] : GroupId.literals),
        openRows: () => (isAllOpen ? [] : ROW_IDS),
        pointed: () => null,
      });
    },
    PickedRange: ($, { range }) =>
      $.evolve({ range: () => range, pointed: () => null }),
    Sorted: ($, { group, sort }) =>
      $.evolve({ sorts: (sorts) => ({ ...sorts, [group]: sort }) }),
    PointedAt: ($, { group, row, day }) =>
      $.evolve({ pointed: () => (day === null ? null : { group, row, day }) }),
    Resized: ($, { width }) => $.evolve({ width: () => width }),
  },
  view: (h, model) => {
    const { range } = model;
    const isCompact = model.width !== null && model.width < COMPACT_BELOW;

    const detailChart = (
      group: Pick<Group<Account>, "id" | "summaryLabel" | "isLiability">,
      id: string,
    ) => {
      const points = windowOf(id, range);
      const first = points[0] ?? 0;
      const last = points.at(-1) ?? 0;
      const isGood = group.isLiability === true ? last <= first : last >= first;
      const values = points.map((cents) => cents / 100);
      return Chart(h, {
        key: `chart-${id}`,
        props: {
          data: values.map((value, index) => ({
            day: dayFormat.format(TODAY - (values.length - 1 - index) * DAY_MS),
            value,
          })),
          xKey: "day",
          series: [
            area("value", {
              label: group.summaryLabel,
              color:
                dataVars[
                  isGood
                    ? "--color-data-categorical-green"
                    : "--color-data-categorical-red"
                ],
              gradient: true,
              opacity: 0.2,
              stroke: true,
              formatValue: currency("$", {
                compact: false,
                maximumFractionDigits: 0,
              }),
            }),
            referenceLine({
              y: first / 100,
              color: colorVars["--color-border"],
              strokeDasharray: "3 3",
            }),
          ],
          height: 132,
          // Room at the ends for half of the first and last dates.
          margin: { top: 4, right: 24, bottom: 24, left: 24 },
          yDomain: [Math.min(...values), Math.max(...values)],
          axes: [{ position: "bottom", maxTicks: 5, showAxisLine: false }],
          tooltip: true,
          activeIndex:
            model.pointed?.group === group.id ? model.pointed.day : null,
        },
        onEmit: {
          PressedPoint: () => undefined,
          ChangedActive: ({ index }) =>
            TableCollapsibleMessage.PointedAt({
              group: group.id,
              row: id,
              day: index,
            }),
        },
      });
    };

    const accountGroup = <T extends Account>(group: Group<T>) => {
      const isLiability = group.isLiability === true;
      const { id, name } = group;
      return Card(h, { padding: 2 }).children(
        Collapsible(h, {
          key: id,
          props: { open: model.openGroups.includes(id) },
          onEmit: {
            Settled: () => undefined,
            Toggled: () => TableCollapsibleMessage.ToggledGroup({ group: id }),
          },
          trigger: HStack(h, {
            gap: 2,
            vAlign: "center",
            hAlign: "between",
            paddingBlock: 2,
            paddingInline: 2,
          }).children(
            HStack(h, { gap: 2, vAlign: "center" }).children(
              HStack(h, { xstyle: styles.tile }).children(
                Icon(h, { icon: GROUP_ICON[id], size: "sm" }),
              ),
              Text(h, { weight: "semibold" }).children(group.title),
              Badge(h, {
                variant: "neutral",
                label: String(group.rows.length),
                xstyle: styles.count,
              }),
            ),
            HStack(h, { gap: 2, vAlign: "center" }).children(
              Text(h, { color: "secondary" }).children(group.summaryLabel),
              Text(h, { weight: "semibold", hasTabularNumbers: true }).children(
                money(TOTALS[id]),
              ),
            ),
          ),
          children: VStack(h, { paddingBlockStart: 3 }).children(
            Table(h, {
              key: `table-${id}`,
              "aria-label": group.title,
              data: sortTableData(group.rows, model.sorts[id], {
                name: byName,
                ...group.comparators,
                change: (a, b) => changeOf(a.id, range) - changeOf(b.id, range),
              }),
              columns: isCompact
                ? [
                    name,
                    compactColumn(
                      h,
                      range,
                      isLiability,
                      group.headline,
                      group.cents,
                    ),
                  ]
                : [name, ...group.middle, changeColumn(h, range, isLiability)],
              idKey: "id",
              density: "compact",
              dividers: "rows",
              sortable: {
                sort: model.sorts[id],
                onSortChange: (sort) =>
                  TableCollapsibleMessage.Sorted({ group: id, sort }),
              },
              rowExpansion: {
                expandedKeys: model.openRows,
                onExpandedKeysChange: (ids) =>
                  TableCollapsibleMessage.ToggledRows({ ids }),
                getRowLabel: (row) => row.name,
                renderExpanded: (row) =>
                  h.div
                    .attr("role", "group")
                    .attr("aria-label", row.name)
                    .children(detailChart(group, row.id)),
              },
            }),
          ),
        }),
      );
    };

    return Layout(h, {
      height: "auto",
      contentWidth: 1200,
      xstyle: styles.page,
      header: LayoutHeader(
        h,
        { padding: 4 },
        HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
          VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
            VStack(h, { gap: 0.5 }).children(
              Heading(h, { level: 1 }).children("Connected accounts"),
              Text(h, { type: "supporting" }).children(
                `Net position ${money(NET_CENTS)} across ${String(ROW_IDS.length)} accounts`,
              ),
            ),
          ),
          Button(h, {
            label: isEverythingOpen(model) ? "Collapse all" : "Expand all",
            variant: "ghost",
            onPress: TableCollapsibleMessage.PressedToggleAll(),
          }),
          RangeControl(
            h,
            {
              key: "range",
              label: "Time range",
              props: { value: range },
              onEmit: {
                Picked: ({ value }) =>
                  TableCollapsibleMessage.PickedRange({ range: value }),
              },
            },
            Range.literals.map((value) => ({ value, label: value })),
          ),
        ),
      ),
      content: LayoutContent(h, { role: "main", padding: 4 }).children(
        VStack(h, { gap: 4 })
          .onMount(
            HtmlMount.Size().pipe(
              Mount.map(({ width }) =>
                TableCollapsibleMessage.Resized({ width }),
              ),
            ),
          )
          .children(
            accountGroup<BankAccount>({
              id: "bank",
              title: "Bank accounts",
              summaryLabel: "Available",
              rows: BANK_ACCOUNTS,
              cents: (account) => account.availableCents,
              name: nameColumn(
                h,
                "Account",
                ({ institution, mask }) => `${institution} · ${mask}`,
              ),
              headline: { key: "available", header: "Available" },
              middle: [
                {
                  key: "kind",
                  header: "Type",
                  sortable: true,
                  width: pixel(150),
                  renderCell: ({ kind }) => Text(h).children(kind),
                },
                moneyColumn(
                  h,
                  "available",
                  "Available",
                  (account) => account.availableCents,
                ),
              ],
              comparators: {
                kind: (a, b) => a.kind.localeCompare(b.kind, "en"),
                available: (a, b) => a.availableCents - b.availableCents,
              },
            }),
            accountGroup<CreditCard>({
              id: "cards",
              title: "Credit cards",
              summaryLabel: "Outstanding",
              isLiability: true,
              rows: CREDIT_CARDS,
              cents: (card) => card.balanceCents,
              name: nameColumn(
                h,
                "Card",
                ({ issuer, mask }) => `${issuer} · ${mask}`,
              ),
              headline: { key: "balance", header: "Balance" },
              middle: [
                {
                  key: "utilization",
                  header: "Utilization",
                  sortable: true,
                  width: pixel(150),
                  renderCell: (card) => utilization(h, card),
                },
                moneyColumn(
                  h,
                  "balance",
                  "Balance",
                  (card) => card.balanceCents,
                ),
                moneyColumn(h, "limit", "Limit", (card) => card.limitCents),
              ],
              comparators: {
                utilization: (a, b) => utilizationOf(a) - utilizationOf(b),
                balance: (a, b) => a.balanceCents - b.balanceCents,
                limit: (a, b) => a.limitCents - b.limitCents,
              },
            }),
            accountGroup<Processor>({
              id: "processors",
              title: "Payment processors",
              summaryLabel: "Pending payout",
              rows: PROCESSORS,
              cents: (processor) => processor.pendingPayoutCents,
              name: nameColumn(h, "Processor", ({ merchantId }) => merchantId),
              headline: { key: "pendingPayout", header: "Pending payout" },
              middle: [
                moneyColumn(
                  h,
                  "pendingPayout",
                  "Pending payout",
                  (processor) => processor.pendingPayoutCents,
                ),
                moneyColumn(
                  h,
                  "feesMtd",
                  "Fees (MTD)",
                  (processor) => processor.feesMtdCents,
                ),
              ],
              comparators: {
                pendingPayout: (a, b) =>
                  a.pendingPayoutCents - b.pendingPayoutCents,
                feesMtd: (a, b) => a.feesMtdCents - b.feesMtdCents,
              },
            }),
            accountGroup<Investment>({
              id: "investments",
              title: "Investment accounts",
              summaryLabel: "Market value",
              rows: INVESTMENTS,
              cents: (account) => account.marketValueCents,
              name: nameColumn(h, "Account", ({ custodian }) => custodian),
              headline: { key: "marketValue", header: "Market value" },
              middle: [
                moneyColumn(
                  h,
                  "marketValue",
                  "Market value",
                  (account) => account.marketValueCents,
                ),
                moneyColumn(
                  h,
                  "costBasis",
                  "Cost basis",
                  (account) => account.costBasisCents,
                ),
              ],
              comparators: {
                marketValue: (a, b) => a.marketValueCents - b.marketValueCents,
                costBasis: (a, b) => a.costBasisCents - b.costBasisCents,
              },
            }),
          ),
      ),
    });
  },
});
