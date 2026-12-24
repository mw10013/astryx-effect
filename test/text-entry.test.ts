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
  name: "type" | "Enter" | "Tab" | "Send" | "change",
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
const read = (box: Box, text: string) => {
  if (isTime(box)) {
    const { h, m, half } =
      /^(?<h>\d+):(?<m>\d\d) (?<half>am|pm)$/u.exec(text)?.groups ?? {};
    return h === undefined
      ? undefined
      : `2025-06-18T${pad((Number(h) % 12) + (half === "pm" ? 12 : 0))}:${m}`;
  }
  const { month, day, year } =
    /^(?<month>\d+)\/(?<day>\d+)\/(?<year>\d+)$/u.exec(text)?.groups ?? {};
  return month === undefined
    ? undefined
    : `${year}-${pad(month)}-${pad(day ?? "")}T00:00`;
};

interface Rules {
  readonly app: App;
  readonly typing: string | undefined;
  readonly refused: string | undefined;
  readonly beganWhileLoading: boolean;
  readonly submits: number;
}

const isLocked = ({ readOnly, disabled }: App) => readOnly || disabled;
const isAllowed = ({ min, max }: App, value: string) =>
  value >= min && value <= max;

/** Refused text that wider bounds allow again hides until they narrow (#294). */
const shownRefusal = (box: Box, { app, refused }: Rules) => {
  if (refused === undefined || isLocked(app)) return undefined;
  const value = read(box, refused);
  return value !== undefined && isAllowed(app, value) ? undefined : refused;
};
const messageFor = (box: Box, app: App, text: string) => {
  if (isTime(box)) return text === "" ? "Enter a time" : "Invalid time";
  return read(box, text) === undefined
    ? "Invalid date"
    : `Enter a date from ${shownDate(app.min)} to ${shownDate(app.max)}`;
};
const takesKeys = (box: Box, state: Rules) =>
  !isLocked(state.app) &&
  (!state.app.isLoading ||
    box === "time" ||
    state.beganWhileLoading ||
    shownRefusal(box, state) !== undefined);

const isSameEntry = (box: Box, a: string | null, b: string | null) =>
  isTime(box) ? a === b : a?.slice(0, 10) === b?.slice(0, 10);
/** A typed day keeps the time the value had. */
const joined = (box: Box, value: string | null, held: string | null) =>
  isTime(box) || value === null || held === null
    ? value
    : value.slice(0, 11) + held.slice(11);

const commit = (box: Box, state: Rules): Rules => {
  const text = state.typing;
  const settled = { ...state, typing: undefined, beganWhileLoading: false };
  if (text === undefined || isLocked(state.app)) return settled;
  const value = text === "" ? null : read(box, text);
  const isRefused =
    value === undefined ||
    (value === null
      ? box === "date-time's time"
      : !isAllowed(state.app, value));
  return isRefused
    ? { ...settled, refused: text }
    : {
        ...settled,
        refused: undefined,
        app: { ...state.app, value: joined(box, value, state.app.value) },
      };
};
const submit = (box: Box, state: Rules): Rules =>
  shownRefusal(box, state) === undefined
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

const act = (box: Box, state: Rules, [name, arg]: Step): Rules => {
  if (name === "change") return change(box, state, arg as Partial<App>);
  if (name === "type") {
    return takesKeys(box, state)
      ? {
          ...state,
          typing: String(arg),
          refused: undefined,
          beganWhileLoading: state.app.isLoading || state.beganWhileLoading,
        }
      : state;
  }
  if (name === "Tab") return commit(box, state);
  if (name === "Send") return submit(box, commit(box, state));
  if (state.app.disabled) return state;
  if (state.app.readOnly) return submit(box, state);
  const committed = commit(box, state);
  const isHeld =
    (state.app.isLoading && box !== "time") ||
    (!isTime(box) && state.typing !== undefined);
  return isHeld ? committed : submit(box, committed);
};

const see = (box: Box, state: Rules) => {
  const { app, typing } = state;
  const refused = shownRefusal(box, state);
  const text = isLocked(app) ? undefined : (typing ?? refused);
  return {
    text: text ?? show(box, app.value),
    isInvalid: refused !== undefined,
    alert: refused === undefined ? "" : messageFor(box, app, refused),
    takesKeys: takesKeys(box, state),
  };
};
const seeEnd = (box: Box, state: Rules) => {
  const { value, disabled } = state.app;
  const posts =
    disabled || isDateTime(box)
      ? undefined
      : value === null
        ? ""
        : box === "time"
          ? value.slice(11)
          : value.slice(0, 10);
  return {
    ...see(box, state),
    value,
    submits: Array.from({ length: state.submits }, () => ({
      posts,
      holds: value,
    })),
  };
};
const isDateTime = (box: Box) => box.startsWith("date-time");

const casesFor = (box: Box) => {
  const { good, next, out, start, other, wide, narrow } = textsOf(box);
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
    Send: [["Send"]],
  };
  const acrossLoading: readonly Step[] = [
    ["change", { isLoading: true }],
    ["type", good],
    ["change", { isLoading: false }],
    ["type", out],
    ["change", { isLoading: true }],
    ["type", next],
    ["Tab"],
  ];
  return Object.entries(holds).flatMap(([hold, text]) =>
    ["still in it", "Enter", "Tab"].flatMap((leave) =>
      Object.entries(changes).flatMap(([name, [made, undone]]) =>
        (name === "nothing" ? [false] : [false, true]).flatMap((isUndone) =>
          Object.entries({
            ...nexts,
            ...(name === "nothing" && {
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
              name: `${hold}, ${leave}, ${name}${isUndone ? " and back" : ""}, ${ending}`,
              setup: { ...start, box },
              before,
              after,
            };
          }),
        ),
      ),
    ),
  );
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
    beganWhileLoading: false,
    submits: 0,
  };
  for (const step of before) state = act(box, state, step);
  state = { ...state, submits: 0 };
  const seen: unknown[] = [see(box, state)];
  for (const step of after) {
    state = act(box, state, step);
    seen.push(seeEnd(box, state));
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
