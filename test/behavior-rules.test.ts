import { assert, describe, it } from "@effect/vitest";

import { claimsOf, silencesIn } from "#behavior/claims.ts";
import { journeysOf } from "#behavior/journeys.ts";
import { LOAD } from "#behavior/moves.ts";
import { judge, type RuleName, RULES } from "#behavior/rules.ts";
import { subject as calendarRange } from "#behavior/subjects/Calendar.range/subject.ts";
import { subject as contextMenu } from "#behavior/subjects/ContextMenu/subject.ts";
import { subject as alertOrDialog } from "#behavior/subjects/Dialog/subject.ts";
import { subject as fileInput } from "#behavior/subjects/FileInput/subject.ts";
import { subject as hoverCard } from "#behavior/subjects/HoverCard/subject.ts";
import { subject as infoTip } from "#behavior/subjects/InfoTip/subject.ts";
import { subject as lightbox } from "#behavior/subjects/Lightbox/subject.ts";
import { subject as multiSelector } from "#behavior/subjects/MultiSelector/subject.ts";
import { subject as slider } from "#behavior/subjects/Slider/subject.ts";
import { subject as timeInput } from "#behavior/subjects/TimeInput/subject.ts";
import { subject as toast } from "#behavior/subjects/Toast/subject.ts";
import { subject as toolbar } from "#behavior/subjects/Toolbar/subject.ts";
import { subject as topNavMenu } from "#behavior/subjects/TopNavMenu/subject.ts";
import { subject as typeahead } from "#behavior/subjects/Typeahead/subject.ts";
import {
  describeJourney,
  NO_VALUE,
  type Place,
  type Snapshot,
  type State,
  type Step,
  type Subject,
  type Trace,
} from "#behavior/trace.ts";

type Changes = Partial<Omit<Snapshot, "focus">> & {
  readonly focus?: string;
  readonly focusName?: string;
  readonly isBox?: boolean;
};

const PAGE: Snapshot = {
  text: "",
  selection: [0, 0],
  shown: "",
  stored: null,
  hasField: true,
  layers: [],
  hasNotice: false,
  isHalfPicked: false,
  disabled: [],
  did: [],
  option: null,
  active: null,
  flips: 0,
  focus: {
    on: "field",
    name: "",
    isVisible: true,
    isBox: false,
    inPopup: false,
  },
  submits: [],
  errors: [],
  selected: "",
  unsettled: false,
};

const look = (
  from: Snapshot,
  { focus, focusName, isBox, ...rest }: Changes,
): Snapshot => ({
  ...from,
  flips: 0,
  ...rest,
  focus: {
    ...from.focus,
    on: focus ?? from.focus.on,
    name: focusName ?? from.focus.name,
    isBox: isBox ?? false,
  },
});

const trace = (
  subject: Subject,
  start: Changes,
  moves: readonly (readonly [Step, Changes])[],
  {
    place = "form",
    state = "value",
    variant = "",
  }: { place?: Place; state?: State; variant?: string } = {},
): Trace => {
  const snapshots = [look(PAGE, start)];
  for (const [, change] of moves) {
    snapshots.push(look(snapshots.at(-1) ?? PAGE, change));
  }
  return {
    subject,
    side: "effect",
    journey: {
      variant,
      place,
      state,
      steps: moves.map(([step]) => step),
    },
    snapshots,
  };
};

const key = (name: string): Step => ({ do: "key", key: name });
const type = (text: string): Step => ({ do: "type", text });
const press = (part: "field" | "clear" | "send" | "option"): Step => ({
  do: "press",
  part,
});

const HOVER: Step = { do: "hover", part: "field" };
const LEAVE: Step = { do: "leave" };
const RIGHT_PRESS: Step = { do: "right-press", part: "field" };
const WAIT: Step = { do: "wait", seconds: 10 };
const LOCK: Step = { do: "lock", to: "read-only" };

const row = (name: string) => ({ name, isDisabled: false });
const judgeSteps = (one: Trace) =>
  judge(one).filter(({ step }) => step !== LOAD);
const rulesOf = (one: Trace) => judgeSteps(one).map(({ rule }) => rule);
const rulesOnLoad = (page: Changes) =>
  judge(trace(timeInput, page, [])).map(({ rule }) => rule);

const TEN = { text: "10:30 AM", shown: "10:30 AM", stored: "10:30" };
const LATE = { text: "7:00 pm", shown: "7:00 pm" };
const PARIS = { text: "Paris", shown: "Paris", stored: "par" };

const PLANTED: Readonly<
  Record<RuleName, { readonly bad: Trace; readonly good: Trace }>
> = {
  "text-kept": {
    bad: trace(typeahead, { text: "Lon", shown: "Lon", selection: [0, 3] }, [
      [type("xyz"), { text: "yz", shown: "yz" }],
    ]),
    good: trace(typeahead, { text: "Lon", shown: "Lon", selection: [2, 2] }, [
      [type("xyz"), { text: "Loxyzn", shown: "Loxyzn" }],
    ]),
  },
  "focus-kept": {
    bad: trace(typeahead, { text: "Lon", shown: "Lon" }, [
      [key("Enter"), { ...PARIS, focus: "body" }],
    ]),
    good: trace(typeahead, { text: "Lon", shown: "Lon" }, [
      [key("Enter"), PARIS],
    ]),
  },
  "submit-honest": {
    bad: trace(timeInput, { ...TEN, ...LATE }, [
      [key("Enter"), { submits: ["10:30"] }],
    ]),
    good: trace(timeInput, { ...TEN, ...LATE, selection: [0, 7] }, [
      [key("Enter"), {}],
      [type("2:00 pm"), { text: "2:00 pm", shown: "2:00 pm" }],
      [
        key("Enter"),
        {
          text: "2:00 PM",
          shown: "2:00 PM",
          stored: "14:00",
          submits: ["14:00"],
        },
      ],
    ]),
  },
  "shows-value": {
    bad: trace(timeInput, { ...TEN, text: "2:00 pm", shown: "2:00 pm" }, [
      [key("ArrowUp"), { stored: "14:01" }],
    ]),
    good: trace(timeInput, { ...TEN, text: "2:00 pm", shown: "2:00 pm" }, [
      [key("ArrowUp"), { text: "2:01 PM", shown: "2:01 PM", stored: "14:01" }],
    ]),
  },
  "takes-effect": {
    bad: trace(
      typeahead,
      { text: "Lon", shown: "Lon", layers: ["popup"], active: row("London") },
      [[key("Enter"), { text: "", shown: "", layers: [], active: null }]],
    ),
    good: trace(
      typeahead,
      { text: "Lon", shown: "Lon", layers: ["popup"], active: row("London") },
      [
        [
          key("Enter"),
          {
            text: "London",
            shown: "London",
            stored: "lon",
            layers: [],
            active: null,
          },
        ],
      ],
    ),
  },
  reached: {
    bad: trace(typeahead, PARIS, [[press("clear"), { missed: "absent" }]]),
    good: trace(typeahead, {}, [[press("clear"), { missed: "absent" }]]),
  },
  "one-layer": {
    bad: trace(
      typeahead,
      { ...PARIS, layers: ["dialog", "popup"] },
      [[key("Escape"), { layers: [], hasField: false, focus: "opener" }]],
      { place: "dialog" },
    ),
    good: trace(
      typeahead,
      { ...PARIS, layers: ["dialog", "popup"] },
      [
        [key("Escape"), { layers: ["dialog"] }],
        [key("Escape"), { layers: [], hasField: false, focus: "opener" }],
      ],
      { place: "dialog" },
    ),
  },
  "press-opens-once": {
    bad: trace(multiSelector, { text: null, stored: [] }, [
      [key("Enter"), { flips: 2 }],
    ]),
    good: trace(multiSelector, { text: null, stored: [] }, [
      [key("Enter"), { flips: 1, layers: ["popup"], focus: "text", text: "" }],
    ]),
  },
  "tab-closes": {
    bad: trace(
      multiSelector,
      { stored: [], layers: ["popup"], focus: "text" },
      [[key("Shift+Tab"), { focus: "field" }]],
    ),
    good: trace(
      multiSelector,
      { stored: [], layers: ["popup"], focus: "text" },
      [[key("Shift+Tab"), { focus: "field", layers: [], text: null }]],
    ),
  },
  "read-only": {
    bad: trace(typeahead, {}, [[key("ArrowDown"), { layers: ["popup"] }]], {
      state: "read-only-empty",
    }),
    good: trace(typeahead, {}, [[key("Enter"), { submits: [null] }]], {
      state: "read-only-empty",
    }),
  },
  clear: {
    bad: trace(timeInput, { ...TEN, ...LATE }, [[press("clear"), {}]]),
    good: trace(timeInput, { ...TEN, ...LATE }, [
      [press("clear"), { text: "", shown: "", stored: null }],
    ]),
  },
  alive: {
    bad: trace(multiSelector, { stored: [], layers: ["popup"] }, [
      [press("option"), { errors: ["two siblings share the key div[gift]"] }],
    ]),
    good: trace(multiSelector, { stored: [], layers: ["popup"] }, [
      [press("option"), { stored: ["new"], shown: "New arrival" }],
    ]),
  },
  "drag-selects": {
    bad: trace(
      typeahead,
      { layers: ["dialog"], focus: "before" },
      [[{ do: "drag" }, { selected: "" }]],
      { place: "dialog" },
    ),
    good: trace(
      typeahead,
      { layers: ["dialog"], focus: "before" },
      [[{ do: "drag" }, { selected: "Choose one" }]],
      { place: "dialog" },
    ),
  },
  "hover-opens": {
    bad: trace(hoverCard, { focus: "body" }, [
      [HOVER, { layers: ["tooltip"] }],
      [LEAVE, {}],
    ]),
    good: trace(hoverCard, { focus: "body" }, [
      [HOVER, { layers: ["tooltip"] }],
      [{ do: "hover", part: "layer" }, {}],
      [LEAVE, { layers: [] }],
    ]),
  },
  "notice-leaves": {
    bad: trace(toast, { hasNotice: true }, [[WAIT, {}]]),
    good: trace(toast, {}, [
      [press("field"), { hasNotice: true }],
      [{ do: "hover", part: "layer" }, {}],
      [WAIT, {}],
      [LEAVE, {}],
      [WAIT, { hasNotice: false }],
    ]),
  },
  "acts-once": {
    bad: trace(toolbar, {}, [[key("Enter"), { did: ["field", "field"] }]]),
    good: trace(toolbar, {}, [
      [key("Enter"), { did: ["field"] }],
      [key("ArrowRight"), { focus: "own:Move" }],
      [key("Space"), { did: ["field", "own:Move"] }],
    ]),
  },
  roves: {
    bad: trace(toolbar, { focusName: "Copy" }, [
      [key("ArrowRight"), { focusName: "Trash", focus: "own:Trash" }],
    ]),
    good: trace(toolbar, { focusName: "Copy" }, [
      [key("ArrowRight"), { focusName: "Move", focus: "own:Move" }],
      [key("End"), { focusName: "Trash", focus: "own:Trash" }],
      [key("ArrowRight"), { focusName: "Copy", focus: "field" }],
    ]),
  },
};

const RULE_NAMES = Object.keys(RULES) as RuleName[];

describe("behavior rules", () => {
  it.each(RULE_NAMES)("%s rejects its planted bad trace", (rule) => {
    assert.deepStrictEqual(rulesOf(PLANTED[rule].bad), [rule]);
  });

  it.each(RULE_NAMES)("%s accepts its good trace", (rule) => {
    assert.deepStrictEqual(rulesOf(PLANTED[rule].good), []);
  });
});

describe("shows-value", () => {
  const leave = (shown: Changes) =>
    rulesOf(trace(timeInput, TEN, [[key("Tab"), { focus: "note", ...shown }]]));

  it("rejects a field that shows another value on load", () => {
    assert.deepStrictEqual(rulesOnLoad({ ...TEN, shown: "2:00 PM" }), [
      "shows-value",
    ]);
  });

  it("rejects a field that shows another value once left", () => {
    assert.deepStrictEqual(leave({ text: "", shown: "" }), ["shows-value"]);
  });

  it("accepts a field that keeps its value, or a time it refused", () => {
    assert.deepStrictEqual([...leave({}), ...leave(LATE)], []);
  });
});

describe("takes-effect", () => {
  const LIST = {
    shown: "On sale",
    stored: ["sale"],
    layers: ["popup"],
    focus: "text",
  } as const;
  const pick = (name: string, left: Changes) =>
    rulesOf(
      trace(multiSelector, { ...LIST, option: row(name) }, [
        [press("option"), left],
      ]),
    );
  const BOTH = { shown: "On sale, New arrival", stored: ["sale", "new"] };

  it("rejects a pick that drops the other values", () => {
    assert.deepStrictEqual(
      pick("New arrival", { shown: "New arrival", stored: ["new"] }),
      ["takes-effect"],
    );
  });

  it("accepts a pick that joins, leaves or creates", () => {
    assert.deepStrictEqual(
      [
        ...pick("New arrival", BOTH),
        ...pick("On sale", { shown: "", stored: [] }),
        ...pick('Create "Disc"', {
          shown: "On sale, Disc",
          stored: ["sale", "Disc"],
        }),
      ],
      [],
    );
  });

  const search = (offered: string) =>
    rulesOf(
      trace(multiSelector, { ...LIST, option: row("On sale") }, [
        [type("Disc"), { text: "Disc", option: row(offered) }],
      ]),
    );

  it("rejects a search that filters nothing", () => {
    assert.deepStrictEqual(search("On sale"), ["takes-effect"]);
  });

  it("accepts a search that leaves the rows it names", () => {
    assert.deepStrictEqual(search("Discounted"), []);
  });

  it("rejects a Space on a row that picks nothing", () => {
    assert.deepStrictEqual(
      rulesOf(
        trace(
          multiSelector,
          { ...LIST, focus: "option", text: null, active: row("New arrival") },
          [[key("Space"), {}]],
        ),
      ),
      ["takes-effect"],
    );
  });

  it("rejects a disabled row that is picked", () => {
    assert.deepStrictEqual(
      rulesOf(
        trace(
          multiSelector,
          { ...LIST, option: { name: "New arrival", isDisabled: true } },
          [[press("option"), BOTH]],
        ),
      ),
      ["takes-effect"],
    );
  });

  const arrow = (from: Changes, left: Changes) =>
    rulesOf(trace(timeInput, from, [[key("ArrowUp"), left]]));
  const NEXT = { text: "10:31 AM", shown: "10:31 AM", stored: "10:31" };

  it("rejects an arrow key that steps nothing", () => {
    assert.deepStrictEqual(arrow(TEN, {}), ["takes-effect"]);
  });

  it("rejects an arrow key that steps the time before the typed one", () => {
    assert.deepStrictEqual(
      arrow({ ...TEN, text: "2:00 pm", shown: "2:00 pm" }, NEXT),
      ["takes-effect"],
    );
  });

  it("accepts an arrow key that steps the time", () => {
    assert.deepStrictEqual(arrow(TEN, NEXT), []);
  });
});

describe("reached", () => {
  const option = (variant: string, text: string, isMissed: boolean) => {
    const one = trace(typeahead, { text, shown: text }, [
      [press("option"), isMissed ? { missed: "absent" } : {}],
    ]);
    return rulesOf({ ...one, journey: { ...one.journey, variant } });
  };

  it("rejects a list that opens in one variant alone", () => {
    assert.deepStrictEqual(option("entries-on-focus", "", true), ["reached"]);
  });

  it("accepts a miss the subject states", () => {
    assert.deepStrictEqual(option("plain", "", true), []);
  });

  it("accepts a part the open list covers", () => {
    assert.deepStrictEqual(
      rulesOf(
        trace(typeahead, { layers: ["popup"] }, [
          [press("send"), { missed: "covered" }],
        ]),
      ),
      [],
    );
  });

  it("rejects a stated miss that was reached", () => {
    assert.deepStrictEqual(option("plain", "", false), ["reached"]);
  });
});

describe("alive", () => {
  it.each([
    ["an error", { errors: ["boom"] }],
    ["a page that never settles", { unsettled: true }],
  ])("rejects %s on load", (_, page) => {
    assert.deepStrictEqual(rulesOnLoad(page), ["alive"]);
  });

  it("rejects an error in a step that found nothing", () => {
    assert.deepStrictEqual(
      rulesOf(
        trace(typeahead, {}, [
          [press("clear"), { missed: "absent", errors: ["boom"] }],
        ]),
      ),
      ["alive"],
    );
  });
});

describe("focus-kept", () => {
  const missed = (left: Changes) =>
    rulesOf(
      trace(typeahead, {}, [[press("clear"), { missed: "absent", ...left }]]),
    );

  it("rejects focus lost in a step that found nothing", () => {
    assert.deepStrictEqual(missed({ focus: "body" }), ["focus-kept"]);
  });

  it("accepts a step that found nothing and moved nothing", () => {
    assert.deepStrictEqual(missed({}), []);
  });
});

describe("submit-honest", () => {
  it("rejects a clear button that submits", () => {
    assert.deepStrictEqual(
      judgeSteps(
        trace(timeInput, TEN, [
          [
            press("clear"),
            { text: "", shown: "", stored: null, submits: [null] },
          ],
        ]),
      ).map(({ message }) => message),
      [
        "press clear submitted the form",
        'posted null while the field showed "10:30 AM", "10:30"',
      ],
    );
  });

  const disabledPost = (posted: string | null) =>
    judgeSteps(
      trace(
        typeahead,
        PARIS,
        [[press("send"), { focus: "send", submits: [posted] }]],
        { state: "disabled" },
      ),
    ).map(({ message }) => message);

  it("rejects a disabled field that posts its value", () => {
    assert.deepStrictEqual(disabledPost("par"), [
      'a disabled field posted "par"',
    ]);
  });

  it("accepts a disabled field that posts nothing", () => {
    assert.deepStrictEqual(disabledPost(null), []);
  });

  it("rejects a posted value the app doesn't hold", () => {
    assert.deepStrictEqual(
      judgeSteps(
        trace(timeInput, { ...TEN, ...LATE }, [
          [press("send"), { focus: "send", submits: ["09:09"] }],
        ]),
      ).map(({ message }) => message.split(" ").slice(0, 5).join(" ")),
      ['posted "09:09", and the app', 'posted "09:09" while the field'],
    );
  });
});

describe("text-kept", () => {
  const DIGITS = {
    ...timeInput,
    text: { is: "value", good: "12", chars: "0123456789" },
  } as const;
  const typing = (typed: string, text: string) =>
    judgeSteps(
      trace({ ...DIGITS, value: NO_VALUE }, { selection: [0, 0] }, [
        [type(typed), { text }],
      ]),
    ).map(({ rule }) => rule);

  it("accepts a field that drops the characters it doesn't take", () => {
    assert.deepStrictEqual([...typing(" b1 ", "1"), ...typing("x", "")], []);
  });

  it("rejects a field that drops one it takes, or keeps another", () => {
    assert.deepStrictEqual(
      [...typing("12", "1"), ...typing("1x", "1x")],
      ["text-kept", "text-kept"],
    );
  });

  const space = (text: string) =>
    judgeSteps(
      trace(typeahead, { layers: ["popup"] }, [
        [key("Space"), { text, shown: text }],
      ]),
    ).map(({ rule }) => rule);

  it("rejects a Space over an open list that types nothing", () => {
    assert.deepStrictEqual(space(""), ["text-kept"]);
  });

  it("accepts a Space over an open list that types a space", () => {
    assert.deepStrictEqual(space(" "), []);
  });
});

describe("one-layer", () => {
  const outside = (left: Changes) =>
    judgeSteps(
      trace(
        typeahead,
        { ...PARIS, layers: ["dialog", "popup"] },
        [[{ do: "press", part: "blank" }, left]],
        { place: "dialog" },
      ),
    ).map(({ rule }) => rule);

  it("rejects a press outside a list that closes its dialog too", () => {
    assert.deepStrictEqual(
      outside({ layers: [], hasField: false, focus: "opener" }),
      ["one-layer"],
    );
  });

  const escape = (left: Changes) =>
    judgeSteps(
      trace(
        typeahead,
        { ...PARIS, layers: ["dialog"] },
        [[key("Escape"), { text: "", shown: "", stored: null, ...left }]],
        { place: "dialog" },
      ),
    ).length;

  it("reports an erased value and a closed dialog apart", () => {
    assert.strictEqual(escape({}), 1);
    assert.strictEqual(
      escape({ layers: [], hasField: false, focus: "opener" }),
      2,
    );
  });

  it("rejects a key that closes the dialog", () => {
    assert.deepStrictEqual(
      rulesOf(
        trace(
          typeahead,
          { ...PARIS, layers: ["dialog"] },
          [[key("Enter"), { layers: [], hasField: false, focus: "opener" }]],
          { place: "dialog" },
        ),
      ).filter((rule) => rule === "one-layer"),
      ["one-layer"],
    );
  });

  it("accepts a press outside that closes the list alone", () => {
    assert.deepStrictEqual(outside({ layers: ["dialog"] }), []);
  });
});

describe("hovering", () => {
  const CARD = { layers: ["dialog", "tooltip"] } as const;
  const inDialog = (step: Step, from: Changes, left: Changes) =>
    rulesOf(trace(hoverCard, from, [[step, left]], { place: "dialog" }));

  it("rejects a mouse that opens nothing or moves focus", () => {
    assert.deepStrictEqual(
      [
        ...inDialog(HOVER, { layers: ["dialog"], focus: "before" }, {}),
        ...inDialog(
          HOVER,
          { layers: ["dialog"], focus: "before" },
          {
            ...CARD,
            focus: "field",
          },
        ),
      ],
      ["hover-opens", "focus-kept"],
    );
  });

  it("rejects an Escape that closes the dialog with the card, or no card", () => {
    const closed = { layers: [], hasField: false, focus: "opener" };
    assert.deepStrictEqual(inDialog(key("Escape"), CARD, closed), [
      "one-layer",
    ]);
    assert.deepStrictEqual(inDialog(key("Escape"), CARD, {}), ["one-layer"]);
  });

  it("accepts an Escape that closes the card alone", () => {
    assert.deepStrictEqual(
      inDialog(key("Escape"), CARD, { layers: ["dialog"] }),
      [],
    );
  });
});

describe("a menu that hovering opens", () => {
  const MENU = { layers: ["dialog", "popup"], focus: "before" } as const;
  const inDialog = (step: Step, from: Changes, left: Changes) =>
    rulesOf(trace(topNavMenu, from, [[step, left]], { place: "dialog" }));

  it("rejects a mouse that opens nothing, or leaves it open", () => {
    assert.deepStrictEqual(
      [
        ...inDialog(HOVER, { layers: ["dialog"], focus: "before" }, {}),
        ...inDialog(LEAVE, MENU, {}),
        ...rulesOf(
          trace(topNavMenu, { focus: "body" }, [
            [HOVER, { layers: ["popup"] }],
            [LEAVE, { focus: 'menuitem "Analytics"' }],
          ]),
        ),
      ],
      ["hover-opens", "hover-opens", "hover-opens"],
    );
  });

  it("rejects an Escape that drops focus or closes the dialog too", () => {
    for (const left of [
      { layers: ["dialog"], focus: "send" },
      { layers: [], hasField: false, focus: "opener" },
    ] as const) {
      assert.include(inDialog(key("Escape"), MENU, left), "one-layer");
    }
  });

  it("accepts an Escape that keeps focus or gives it to the field, and Enter in another field", () => {
    assert.deepStrictEqual(
      [
        ...inDialog(key("Escape"), MENU, { layers: ["dialog"] }),
        ...inDialog(key("Escape"), MENU, {
          layers: ["dialog"],
          focus: "field",
        }),
        ...inDialog(key("Enter"), MENU, { submits: [null] }),
      ],
      [],
    );
  });
});

describe("a range half picked", () => {
  const escape = (left: Changes, focus = "own:d8") =>
    rulesOf(
      trace(
        calendarRange,
        { stored: [], layers: ["dialog"], focus, isHalfPicked: true },
        [[key("Escape"), left]],
        { place: "dialog" },
      ),
    );
  const closed = { layers: [], hasField: false, focus: "opener" };

  it("rejects an Escape that keeps it, or closes the dialog with it", () => {
    assert.deepStrictEqual(
      [...escape({}), ...escape({ ...closed, isHalfPicked: false })],
      ["one-layer", "one-layer"],
    );
  });

  it("accepts an Escape that drops it alone, or closes the dialog from elsewhere", () => {
    assert.deepStrictEqual(
      [...escape({ isHalfPicked: false }), ...escape(closed, "send")],
      [],
    );
  });
});

describe("a layer closed by its own control, or by a pick", () => {
  const close = (one: Subject, open: Changes, left: Changes) =>
    ["press", "Enter", "Space"].flatMap((by) =>
      rulesOf(
        trace(one, { ...open, focus: "own:close" }, [
          [by === "press" ? { do: "press", part: "own:close" } : key(by), left],
        ]),
      ),
    );
  const POPUP = { layers: ["popup"], hasField: false } as const;

  it("rejects a dead Close, by mouse and by key", () => {
    assert.deepStrictEqual(
      [
        ...close(alertOrDialog, POPUP, {}),
        ...close(toast, { hasNotice: true }, {}),
      ],
      Array.from({ length: 6 }, () => "takes-effect"),
    );
  });

  it("accepts a Close that closes", () => {
    const closed = { layers: [], hasField: true, focus: "field" };
    assert.deepStrictEqual(
      [
        ...close(alertOrDialog, POPUP, closed),
        ...close(toast, { hasNotice: true }, { hasNotice: false, ...closed }),
      ],
      [],
    );
  });

  const pick = (layers: Snapshot["layers"]) =>
    rulesOf(
      trace(contextMenu, { layers: ["popup"], option: row("Rename") }, [
        [press("option"), { layers, did: ["Rename"] }],
      ]),
    );

  it("rejects a menu that stays open after a pick", () => {
    assert.deepStrictEqual([...pick(["popup"]), ...pick([])], ["takes-effect"]);
  });
});

describe("a tip a press pins", () => {
  const OPEN = { layers: ["tooltip"] } as const;
  const pinned = (...after: readonly Changes[]) =>
    rulesOf(
      trace(infoTip, {}, [
        [HOVER, OPEN],
        [press("field"), after[0] ?? {}],
        [LEAVE, after[1] ?? {}],
        [press("field"), after[2] ?? {}],
      ]),
    );

  it("rejects a press that closes it, a pin that ends, and one that stays", () => {
    assert.deepStrictEqual(
      [
        ...pinned({ layers: [] }, {}, OPEN),
        ...pinned({}, { layers: [] }, {}),
        ...pinned({}, {}, {}),
      ],
      [
        "hover-opens",
        "hover-opens",
        "hover-opens",
        "hover-opens",
        "hover-opens",
      ],
    );
  });

  it("accepts one that stays until the next press", () => {
    assert.deepStrictEqual(pinned({}, {}, { layers: [] }), []);
  });
});

describe("a notice's time", () => {
  const early = (hasNotice: boolean) =>
    rulesOf(
      trace(toast, {}, [
        [press("field"), { hasNotice: true }],
        [{ do: "wait", seconds: 3 }, { hasNotice }],
      ]),
    );

  it("rejects a notice that leaves too early", () => {
    assert.deepStrictEqual(
      [...early(false), ...early(true)],
      ["notice-leaves"],
    );
  });
});

describe("a part that turns off", () => {
  const PHOTO = {
    layers: ["popup"],
    hasField: false,
    stored: "1",
    shown: "1",
    focus: "own:next",
  } as const;
  const useUp = (left: Changes) =>
    rulesOf(
      trace(lightbox, PHOTO, [
        [
          { do: "use-up", part: "own:next", by: "press" },
          { stored: "2", shown: "2", ...left },
        ],
      ]),
    );

  it("rejects one that drops focus as it turns off", () => {
    assert.deepStrictEqual(
      [...useUp({ focus: "body" }), ...useUp({ focus: "own:previous" })],
      ["focus-kept"],
    );
  });

  it("rejects one that is off, and that the subject says nothing about", () => {
    const off = (one: Subject) =>
      rulesOf(
        trace(one, { ...PHOTO, disabled: ["own:next"] }, [[key("End"), {}]]),
      );
    const { next, ...own } = lightbox.parts.own ?? {};
    const silent: Subject = {
      ...lightbox,
      parts: {
        ...lightbox.parts,
        own: { ...own, next: { role: "button", name: next?.name ?? "" } },
      },
    };
    assert.deepStrictEqual([...off(silent), ...off(lightbox)], ["reached"]);
  });
});

describe("what a subject names", () => {
  const silent = (subject: Subject, ...traces: readonly Trace[]) =>
    silencesIn(subject, traces).map((line) => line.split('"')[1]);
  const moves = trace(toolbar, { focusName: "Copy" }, [
    [key("ArrowRight"), { focusName: "Move", focus: "own:Move" }],
  ]);

  it("fails while no rule has judged it", () => {
    assert.strictEqual(silent(toolbar).length, claimsOf(toolbar).length);
    assert.isTrue(silent(toolbar).includes("ArrowRight moves focus"));
    assert.isFalse(silent(toolbar, moves).includes("ArrowRight moves focus"));
  });

  it("fails on names the page doesn't have", () => {
    const misspelt: Subject = {
      ...toolbar,
      roves: {
        names: ["copy", "move"],
        next: "ArrowRight",
        previous: "ArrowLeft",
        loops: "loop",
      },
    };
    assert.isTrue(
      silent(misspelt, { ...moves, subject: misspelt }).includes(
        "ArrowRight moves focus",
      ),
    );
  });

  it("fails on a control that no trait says anything about", () => {
    const unsaid: Subject = { ...alertOrDialog, acts: [] };
    const pressed = trace(unsaid, { layers: ["popup"], focus: "own:save" }, [
      [key("Enter"), {}],
    ]);
    assert.isTrue(silent(unsaid, pressed).includes("Enter on own:save"));
  });
});

describe("a field locked with its list open", () => {
  const lock = (layers: Snapshot["layers"]) =>
    rulesOf(
      trace(multiSelector, { stored: [], layers: ["popup"] }, [
        [{ do: "lock", to: "disabled" }, { layers }],
      ]),
    );

  it("rejects a list that stays open", () => {
    assert.deepStrictEqual([...lock(["popup"]), ...lock([])], ["read-only"]);
  });
});

describe("a right press", () => {
  const opening = (left: Changes) =>
    rulesOf(trace(contextMenu, {}, [[RIGHT_PRESS, left]]));

  it("rejects a menu that opens and closes again, or a row that runs", () => {
    assert.deepStrictEqual(
      [
        ...opening({ flips: 2 }),
        ...opening({ flips: 1, layers: ["popup"], did: ["Rename"] }),
      ],
      ["press-opens-once", "acts-once"],
    );
  });

  it("accepts a menu that opens once", () => {
    assert.deepStrictEqual(opening({ flips: 1, layers: ["popup"] }), []);
  });
});

describe("acts-once", () => {
  const space = (did: readonly string[]) =>
    rulesOf(trace(hoverCard, {}, [[key("Space"), { did }]]));

  it("takes a Space on a link as nothing", () => {
    assert.deepStrictEqual([...space([]), ...space(["field"])], ["acts-once"]);
  });

  const pick = (isDisabled: boolean, did: readonly string[]) =>
    rulesOf(
      trace(
        contextMenu,
        { layers: ["popup"], option: { name: "Rename", isDisabled } },
        [[press("option"), { layers: [], did }]],
      ),
    );

  it("rejects a disabled row that runs, and a row that doesn't", () => {
    assert.deepStrictEqual(
      [...pick(true, ["Rename"]), ...pick(false, [])],
      ["acts-once", "acts-once"],
    );
  });

  it("accepts a row that runs once", () => {
    assert.deepStrictEqual([...pick(true, []), ...pick(false, ["Rename"])], []);
  });
});

describe("a layer pulled, or pressed beside", () => {
  const pull = (hasNotice: boolean) =>
    rulesOf(
      trace(toast, { hasNotice: true }, [
        [{ do: "pull", part: "layer", to: "down" }, { hasNotice }],
      ]),
    );

  it("rejects a notice that stays after a pull that closes it", () => {
    assert.deepStrictEqual([...pull(true), ...pull(false)], ["takes-effect"]);
  });

  const beside = (variant: string, layers: Snapshot["layers"]) =>
    rulesOf(
      trace(
        alertOrDialog,
        { layers: ["popup"], focus: "own:name" },
        [[{ do: "press", part: "blank" }, { layers }]],
        { variant },
      ),
    );

  it("rejects an alert that closes, and a dialog that stays", () => {
    assert.deepStrictEqual(
      [...beside("alert", []), ...beside("dialog", ["popup"])],
      ["one-layer", "one-layer"],
    );
  });

  it("accepts an alert that stays, and a dialog that closes", () => {
    assert.deepStrictEqual(
      [...beside("alert", ["popup"]), ...beside("dialog", [])],
      [],
    );
  });
});

describe("a value set by the mouse, or by files", () => {
  const pull = (value: string) =>
    rulesOf(
      trace(slider, { shown: "4", stored: "4" }, [
        [
          { do: "pull", part: "field", to: "right" },
          { shown: value, stored: value },
        ],
      ]),
    );

  it("rejects a pull that stops short", () => {
    assert.deepStrictEqual([...pull("7"), ...pull("10")], ["takes-effect"]);
  });

  const choose = (files: readonly string[], left: readonly string[]) =>
    rulesOf(
      trace(fileInput, { shown: "dusk.png", stored: ["dusk.png"] }, [
        [
          { do: "choose", by: "press", files },
          { shown: left.join(", "), stored: left },
        ],
      ]),
    );

  it("rejects a refused file that is taken, and a good one that isn't", () => {
    assert.deepStrictEqual(
      [
        ...choose(["notes.txt"], ["notes.txt"]),
        ...choose(["dawn.png"], ["dusk.png"]),
      ],
      ["takes-effect", "takes-effect"],
    );
  });

  it("accepts a good file taken, and a refused one left out", () => {
    assert.deepStrictEqual(
      [
        ...choose(["notes.txt"], ["dusk.png"]),
        ...choose(["dawn.png"], ["dawn.png"]),
      ],
      [],
    );
  });
});

describe("a field the app locks", () => {
  const SOON = { ...TEN, text: "soon", shown: "soon" };
  const locked = (after: Changes, enter: Changes) =>
    rulesOf(
      trace(timeInput, SOON, [
        [LOCK, after],
        [key("Enter"), enter],
      ]),
    );

  it("rejects one that posts a value it doesn't show, or no form", () => {
    assert.deepStrictEqual(
      [...locked({}, { submits: ["10:30"] }), ...locked(TEN, {})],
      ["submit-honest", "read-only"],
    );
  });

  it("rejects one that loses focus", () => {
    assert.deepStrictEqual(
      rulesOf(trace(timeInput, TEN, [[LOCK, { focus: "body" }]])),
      ["focus-kept"],
    );
  });

  it("accepts one that shows its value again and posts it", () => {
    assert.deepStrictEqual(locked(TEN, { submits: ["10:30"] }), []);
  });
});

describe("behavior journeys", () => {
  it("steps an untouched value, and a typed one, twice in a row", () => {
    const ids = journeysOf(timeInput).map((journey) =>
      describeJourney(timeInput, journey),
    );
    for (const steps of [
      "press field, ArrowUp, ArrowUp",
      'tab to field, ControlOrMeta+A, type "2:00 pm", Enter, ArrowDown, ArrowDown',
    ]) {
      assert.include(ids, `TimeInput/bounded/form/value: ${steps}, press send`);
    }
  });

  it.each([multiSelector, timeInput, typeahead])(
    "$name: covers each place and state, with no journey twice",
    (subject) => {
      const journeys = journeysOf(subject);
      const ids = journeys.map((journey) => describeJourney(subject, journey));
      assert.strictEqual(new Set(ids).size, ids.length);
      const settings = new Set(
        journeys.map(({ place, state }) => `${place} ${state}`),
      );
      assert.strictEqual(settings.size, 10);
    },
  );
});
