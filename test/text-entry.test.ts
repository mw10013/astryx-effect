import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import { build, type PluginOption, preview, type PreviewServer } from "vite";

const CLIENT = path.join(import.meta.dirname, "text-entry-client");
const OUT = path.join(
  import.meta.dirname,
  "../node_modules/.vite/text-entry/dist",
);
const PAGES = 4;

const BOXES = ["time", "date", "date-time's date", "date-time's time"] as const;
type Box = (typeof BOXES)[number];
type Step = readonly [
  name:
    | "type"
    | "Enter"
    | "ArrowUp"
    | "Tab"
    | "Send"
    | "change"
    | "blink"
    | "pick",
  arg?: unknown,
];

interface App {
  readonly value: string | null;
  readonly min: string;
  readonly max: string;
  readonly readOnly: boolean;
  readonly disabled: boolean;
  readonly isLoading: boolean;
}
interface Texts {
  readonly good: string;
  readonly next: string;
  readonly out: string;
  readonly start: App;
  readonly other: string;
  readonly wide: string;
  readonly narrow: string;
}

const unlocked = { readOnly: false, disabled: false, isLoading: false };
const TIMES: Texts = {
  good: "2:00 pm",
  next: "3:15 pm",
  out: "7:00 pm",
  start: {
    ...unlocked,
    value: "2025-06-18T10:30",
    min: "2025-06-18T09:00",
    max: "2025-06-18T17:00",
  },
  other: "2025-06-18T11:00",
  wide: "2025-06-18T23:00",
  narrow: "2025-06-18T12:00",
};
const DATES: Texts = {
  good: "6/25/2025",
  next: "6/26/2025",
  out: "7/7/2025",
  start: {
    ...unlocked,
    value: "2025-06-18T00:00",
    min: "2025-06-02T00:00",
    max: "2025-06-27T00:00",
  },
  other: "2025-06-19T00:00",
  wide: "2025-07-31T00:00",
  narrow: "2025-06-20T00:00",
};
const isTime = (box: Box) => box === "time" || box === "date-time's time";
const textsOf = (box: Box) => (isTime(box) ? TIMES : DATES);
const startOf = (box: Box): App => ({
  ...textsOf(box).start,
  ...(box === "date-time's time" && { min: "2025-06-16T20:00" }),
});

const pad = (n: number | string) => String(n).padStart(2, "0");
const shownDate = (iso: string) =>
  `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
const show = (box: Box, value: string | null) => {
  if (value === null) return "";
  if (!isTime(box)) return shownDate(value);
  const hour = Number(value.slice(11, 13));
  const twelve = String(hour % 12 === 0 ? 12 : hour % 12);
  return `${twelve}:${value.slice(14, 16)} ${hour < 12 ? "AM" : "PM"}`;
};
const read = (box: Box, text: string, on = "2025-06-18") => {
  if (isTime(box)) {
    const { h, m, half } =
      /^(?<h>\d+):(?<m>\d\d) (?<half>am|pm)$/iu.exec(text)?.groups ?? {};
    return h === undefined
      ? undefined
      : `${on}T${pad((Number(h) % 12) + (half?.toLowerCase() === "pm" ? 12 : 0))}:${m}`;
  }
  const { month, day, year } =
    /^(?<month>\d+)\/(?<day>\d+)\/(?<year>\d+)$/u.exec(text)?.groups ?? {};
  return month === undefined
    ? undefined
    : `${year}-${pad(month)}-${pad(day ?? "")}T00:00`;
};

type Kind =
  | "unreadable"
  | "empty"
  | "missingDay"
  | "outOfRange"
  | "uncommitted";
interface Report {
  readonly kind: Kind;
  readonly text: string;
  readonly names: string | null;
}
interface Rules {
  readonly app: App;
  readonly typing: string | undefined;
  readonly refused: string | undefined;
  readonly isInBox: boolean;
  readonly asksForDay: boolean;
  readonly beganWhileLoading: boolean;
  readonly submits: number;
  readonly reports: readonly (Report | null)[];
}

const isLocked = ({ readOnly, disabled }: App) => readOnly || disabled;
const isAllowed = ({ min, max }: App, value: string) =>
  value >= min && value <= max;
const readIn = (box: Box, { value }: App, text: string) =>
  read(box, text, value?.slice(0, 10));

const kindOf = (box: Box, { app, refused }: Rules): Kind | undefined => {
  if (refused === undefined || isLocked(app)) return undefined;
  if (refused === "") return "empty";
  const value = readIn(box, app, refused);
  if (value === undefined) return "unreadable";
  if (box === "date-time's time" && app.value === null) return "missingDay";
  return isAllowed(app, value) ? "uncommitted" : "outOfRange";
};
const messageFor = (box: Box, app: App, kind: Kind | undefined) => {
  if (kind === undefined || kind === "uncommitted") return "";
  if (kind === "empty") return "Enter a time";
  if (kind === "missingDay") return "Enter a date";
  if (isTime(box)) return "Invalid time";
  return kind === "unreadable"
    ? "Invalid date"
    : `Enter a date from ${shownDate(app.min)} to ${shownDate(app.max)}`;
};
const takesKeys = (box: Box, state: Rules) =>
  !isLocked(state.app) &&
  (!state.app.isLoading ||
    box === "time" ||
    state.beganWhileLoading ||
    kindOf(box, state) !== undefined);

const isSameEntry = (box: Box, a: string | null, b: string | null) =>
  isTime(box) ? a === b : a?.slice(0, 10) === b?.slice(0, 10);
/** A typed day keeps the time the value had. */
const joined = (box: Box, value: string | null, held: string | null) =>
  isTime(box) || value === null || held === null
    ? value
    : value.slice(0, 11) + held.slice(11);

const take = (box: Box, state: Rules, value: string | null): Rules => ({
  ...state,
  refused: undefined,
  app: { ...state.app, value: joined(box, value, state.app.value) },
});
const commit = (box: Box, state: Rules): Rules => {
  const { app, refused } = state;
  const text = state.typing;
  const settled = { ...state, typing: undefined, beganWhileLoading: false };
  if (text === undefined) {
    return kindOf(box, state) === "uncommitted" && refused !== undefined
      ? take(box, settled, readIn(box, app, refused) ?? null)
      : settled;
  }
  if (isLocked(app)) return settled;
  const isDateTimeTime = box === "date-time's time";
  if (text === "") {
    return isDateTimeTime && app.value !== null
      ? { ...settled, refused: text }
      : take(box, settled, null);
  }
  const value = readIn(box, app, text);
  if (isDateTimeTime && app.value === null && value !== undefined) {
    return { ...settled, refused: show(box, value) };
  }
  return value === undefined || !isAllowed(app, value)
    ? { ...settled, refused: text }
    : take(box, settled, value);
};
const submit = (box: Box, state: Rules): Rules =>
  kindOf(box, state) === undefined
    ? { ...state, submits: state.submits + 1 }
    : state;

const change = (box: Box, state: Rules, props: Partial<App>): Rules => {
  const app = { ...state.app, ...props };
  return {
    ...state,
    app,
    ...(!isSameEntry(box, app.value, state.app.value) && {
      refused: undefined,
    }),
    ...(app.disabled && { typing: undefined, beganWhileLoading: false }),
  };
};
const pick = (state: Rules, text: string): Rules => {
  const day = read("date", text)?.slice(0, 10) ?? "";
  const { app, refused } = state;
  const typed =
    refused === undefined ? undefined : read("date-time's time", refused, day);
  if (typed !== undefined && isAllowed(app, typed)) {
    return { ...state, refused: undefined, app: { ...app, value: typed } };
  }
  const kept = `${day}T${app.value?.slice(11) ?? "00:00"}`;
  const value = kept < app.min ? app.min : kept > app.max ? app.max : kept;
  return { ...state, app: { ...app, value } };
};
const minuteAfter = (iso: string) => {
  const at = new Date(`${iso}:00Z`);
  at.setUTCMinutes(at.getUTCMinutes() + 1);
  return at.toISOString().slice(0, 16);
};
const step = (box: Box, state: Rules): Rules => {
  const { app, typing, refused } = state;
  const needsDay = box === "date-time's time" && app.value === null;
  const allows = (iso: string) => needsDay || isAllowed(app, iso);
  const shown = readIn(box, app, typing ?? refused ?? "");
  const from =
    shown !== undefined && allows(shown)
      ? shown
      : (app.value ?? (needsDay ? "2025-06-18T00:00" : app.min));
  const to = minuteAfter(from);
  if (!allows(to)) return state;
  const settled = { ...state, typing: undefined, beganWhileLoading: false };
  return needsDay
    ? { ...settled, refused: show(box, to) }
    : take(box, settled, to);
};

const next = (box: Box, state: Rules, [name, arg]: Step): Rules => {
  if (name === "blink") return state;
  if (name === "change") return change(box, state, arg as Partial<App>);
  if (name === "pick") return pick(state, String(arg));
  if (name === "type") {
    const isEdit = arg !== "" || see(box, state).text !== "";
    if (!isEdit) return { ...state, isInBox: true };
    return takesKeys(box, state)
      ? {
          ...state,
          typing: String(arg),
          refused: undefined,
          isInBox: true,
          asksForDay: false,
          beganWhileLoading: state.app.isLoading || state.beganWhileLoading,
        }
      : state;
  }
  if (name === "Tab" || name === "Send") {
    const left = {
      ...(state.isInBox ? commit(box, state) : state),
      isInBox: false,
      asksForDay: true,
    };
    if (name === "Tab") return left;
    // The browser moves focus to the first box it refuses: the date box, or the
    // time box while loading makes the date box read-only.
    return kindOf(box, left) === "missingDay"
      ? { ...left, asksForDay: state.app.isLoading }
      : submit(box, left);
  }
  if (state.app.disabled) return state;
  if (name === "ArrowUp") {
    const inBox = { ...state, isInBox: true };
    return takesKeys(box, state)
      ? step(box, { ...inBox, asksForDay: false })
      : inBox;
  }
  const entered = { ...state, isInBox: true, asksForDay: true };
  if (state.app.readOnly) return submit(box, entered);
  const committed = commit(box, entered);
  const isHeld =
    (state.app.isLoading && box !== "time") ||
    (!isTime(box) &&
      (state.typing !== undefined || kindOf(box, state) === "uncommitted"));
  return isHeld ? committed : submit(box, committed);
};

const reportOf = (box: Box, state: Rules): Report | null => {
  const kind = kindOf(box, state);
  const { app, refused } = state;
  if (kind === undefined || refused === undefined) return null;
  const value = readIn(box, app, refused);
  return {
    kind,
    text: refused,
    names: value === undefined ? null : namesOf(box, value),
  };
};
const namesOf = (box: Box, value: string) =>
  isTime(box) ? value.slice(11) : value.slice(0, 10);
const act = (box: Box, state: Rules, step: Step): Rules => {
  const after = next(box, state, step);
  const report = reportOf(box, after);
  const last = after.reports.at(-1) ?? null;
  return JSON.stringify(report) === JSON.stringify(last)
    ? after
    : { ...after, reports: [...after.reports, report] };
};

const see = (box: Box, state: Rules) => {
  const { app, typing, refused, reports } = state;
  const kind = kindOf(box, state);
  const text = isLocked(app)
    ? undefined
    : (typing ?? (kind === undefined ? undefined : refused));
  return {
    text: text ?? show(box, app.value),
    isInvalid:
      kind !== undefined && kind !== "uncommitted" && kind !== "missingDay",
    alert:
      kind === "missingDay" && !state.asksForDay
        ? ""
        : messageFor(box, app, kind),
    takesKeys: takesKeys(box, state),
    isHeld: kind !== undefined,
    posts:
      kind === undefined || isDateTime(box)
        ? (postsOf(box, app) ?? null)
        : refused,
    reports,
  };
};
const postsOf = (box: Box, { value, disabled }: App) =>
  disabled || isDateTime(box)
    ? undefined
    : value === null
      ? ""
      : namesOf(box, value);
const seeEnd = (box: Box, state: Rules) => {
  const { value } = state.app;
  return {
    ...see(box, state),
    value,
    submits: Array.from({ length: state.submits }, () => ({
      posts: postsOf(box, state.app),
      holds: value,
    })),
  };
};
const isDateTime = (box: Box) => box.startsWith("date-time");

const casesFor = (box: Box) =>
  [startOf(box), { ...startOf(box), value: null }].flatMap((start) =>
    casesFrom(box, start),
  );
const casesFrom = (box: Box, start: App) => {
  const { good, next, out, other, wide, narrow } = textsOf(box);
  const holds: Readonly<Record<string, string | undefined>> = {
    stored: undefined,
    good,
    "out of range": out,
    unreadable: "soon",
    emptied: "",
  };
  const changes: Readonly<
    Record<string, readonly [Partial<App>, Partial<App>]>
  > = {
    nothing: [{}, {}],
    "read-only": [{ readOnly: true }, { readOnly: false }],
    disabled: [{ disabled: true }, { disabled: false }],
    loading: [{ isLoading: true }, { isLoading: false }],
    "a new value": [{ value: other }, { value: start.value }],
    ...(box === "date-time's date" && {
      "another time": [{ value: "2025-06-18T11:00" }, { value: start.value }],
    }),
    "wider bounds": [{ max: wide }, { max: start.max }],
    "wider bounds while read-only": [
      { max: wide, readOnly: true },
      { readOnly: false },
    ],
    "narrower bounds": [{ max: narrow }, { max: start.max }],
    "loading and read-only": [
      { isLoading: true, readOnly: true },
      { isLoading: false, readOnly: false },
    ],
    "a new value while read-only": [
      { value: other, readOnly: true },
      { readOnly: false },
    ],
  };
  const nexts: Readonly<Record<string, readonly Step[]>> = {
    "type, Tab": [["type", next], ["Tab"]],
    "Enter, Enter": [["Enter"], ["Enter"]],
    ...(isTime(box) && { "ArrowUp, Tab": [["ArrowUp"], ["Tab"]] }),
    Send: [["Send"]],
  };
  const days: Readonly<Record<string, string>> =
    box === "date-time's time"
      ? {
          "a day with any time": "6/17/2025",
          "the first day, from 8 PM": "6/16/2025",
          "the last day, to 5 PM": "6/18/2025",
        }
      : {};
  const picks = ["Enter", "Tab"].flatMap((leave) =>
    Object.entries(holds).flatMap(([hold, text]) =>
      Object.entries(days).flatMap(([name, day]) =>
        Object.entries(nexts).map(([ending, after]) => ({
          name: `${start.value ?? "no value"}, ${hold}, ${leave}, picks ${name}, ${ending}`,
          setup: { ...start, box },
          before: [
            ...(text === undefined
              ? []
              : ([["type", text], [leave]] as readonly Step[])),
            ["Tab"],
            ["pick", day],
          ] as readonly Step[],
          after,
        })),
      ),
    ),
  );
  const acrossLoading: readonly Step[] = [
    ["change", { isLoading: true }],
    ["type", good],
    ["change", { isLoading: false }],
    ["type", out],
    ["change", { isLoading: true }],
    ["type", next],
    ["Tab"],
  ];
  const changed = Object.entries(holds).flatMap(([hold, text]) =>
    ["still in it", "Enter", "Tab"].flatMap((leave) =>
      Object.entries(changes).flatMap(([name, [made, undone]]) =>
        (name === "nothing" ? [false] : [false, true]).flatMap((isUndone) =>
          Object.entries({
            ...nexts,
            ...(name === "nothing" && {
              "wider and narrower bounds, each for a moment": [
                ["blink", [{ max: wide }, { max: start.max }]],
                ["blink", [{ max: narrow }, { max: start.max }]],
              ] as readonly Step[],
              "type while loading goes on, off and on": acrossLoading,
            }),
          }).map(([ending, after]) => {
            const before: readonly Step[] = [
              ["type", text ?? ""] as const,
              [leave === "Enter" ? "Enter" : "Tab"] as const,
              ["change", made] as const,
              ["change", undone] as const,
            ].filter(
              ([step], i) =>
                (step !== "type" || text !== undefined) &&
                (i !== 1 || leave !== "still in it") &&
                (i !== 3 || isUndone),
            );
            return {
              name: `${start.value ?? "no value"}, ${hold}, ${leave}, ${name}${isUndone ? " and back" : ""}, ${ending}`,
              setup: { ...start, box },
              before,
              after,
            };
          }),
        ),
      ),
    ),
  );
  return [...changed, ...picks];
};

const expected = (
  box: Box,
  { setup, before, after }: ReturnType<typeof casesFor>[number],
) => {
  const { box: _box, ...app } = setup;
  let state: Rules = {
    app,
    typing: undefined,
    refused: undefined,
    isInBox: false,
    asksForDay: false,
    beganWhileLoading: false,
    submits: 0,
    reports: [],
  };
  for (const step of before) state = act(box, state, step);
  state = { ...state, submits: 0 };
  const seen: unknown[] = [see(box, state)];
  for (const step of after) {
    state = act(box, state, step);
    seen.push({
      ...seeEnd(box, state),
      ...(step[0] === "Send" && { knownAtPress: state.reports.at(-1) ?? null }),
    });
  }
  return seen;
};

let server: PreviewServer;
let browser: Browser;

beforeAll(async () => {
  await build({
    configFile: false,
    root: CLIENT,
    logLevel: "silent",
    build: { outDir: OUT, emptyOutDir: true, minify: false, target: "esnext" },
    plugins: [
      stylex.vite({ dev: false, classNamePrefix: "app" }) as PluginOption,
    ],
  });
  server = await preview({
    configFile: false,
    root: CLIENT,
    logLevel: "silent",
    build: { outDir: OUT },
    preview: { port: 0, host: "127.0.0.1" },
  });
  browser = await chromium.launch();
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

describe("text in a date or time box, crossed with what the app changes", () => {
  it.each(BOXES)(
    "%s: shows what it posts, and no refused text without its error",
    async (box) => {
      const cases = casesFor(box);
      const seen = await Promise.all(
        Array.from({ length: PAGES }, async (_, i) => {
          const page = await browser.newPage();
          const errors: string[] = [];
          page.on("pageerror", ({ message }) => errors.push(message));
          await page.goto(server.resolvedUrls?.local[0] ?? "");
          await page.waitForFunction(() => "runCases" in window);
          const results = await page.evaluate(
            (own) =>
              (
                window as unknown as {
                  runCases: (cases: unknown) => Promise<unknown[]>;
                }
              ).runCases(own),
            cases.filter((_case, n) => n % PAGES === i),
          );
          assert.deepStrictEqual(errors, []);
          return results;
        }),
      );
      const wrong = cases.flatMap((one, n) => {
        const got = JSON.stringify(seen[n % PAGES]?.[Math.floor(n / PAGES)]);
        const want = JSON.stringify(expected(box, one));
        return got === want
          ? []
          : [`${one.name}\n  want ${want}\n  got  ${got}`];
      });
      assert.deepStrictEqual(wrong, []);
    },
    60_000,
  );
});
