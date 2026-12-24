import { assert, describe, it } from "@effect/vitest";

import { journeysOf } from "#behavior/journeys.ts";
import { judge, LOAD, type RuleName, RULES } from "#behavior/rules.ts";
import { subject as multiSelector } from "#behavior/subjects/MultiSelector/subject.ts";
import { subject as timeInput } from "#behavior/subjects/TimeInput/subject.ts";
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
  readonly isBox?: boolean;
};

const PAGE: Snapshot = {
  text: "",
  selection: [0, 0],
  shown: "",
  stored: null,
  hasField: true,
  layers: [],
  option: null,
  active: null,
  flips: 0,
  focus: { on: "field", isVisible: true, isBox: false, inPopup: false },
  submits: [],
  errors: [],
  selected: "",
  unsettled: false,
};

const look = (
  from: Snapshot,
  { focus, isBox, ...rest }: Changes,
): Snapshot => ({
  ...from,
  flips: 0,
  ...rest,
  focus: {
    ...from.focus,
    on: focus ?? from.focus.on,
    isBox: isBox ?? false,
  },
});

const trace = (
  subject: Subject,
  start: Changes,
  moves: readonly (readonly [Step, Changes])[],
  { place = "form", state = "value" }: { place?: Place; state?: State } = {},
): Trace => {
  const snapshots = [look(PAGE, start)];
  for (const [, change] of moves) {
    snapshots.push(look(snapshots.at(-1) ?? PAGE, change));
  }
  return {
    subject,
    side: "effect",
    journey: {
      variant: "",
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
