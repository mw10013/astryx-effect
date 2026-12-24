import {
  describeJourney,
  holdsSeveral,
  isEditable,
  isPress,
  type Journey,
  type Part,
  type Place,
  PLACES,
  type Roving,
  type State,
  type Step,
  type Subject,
  type TextTrait,
} from "./trace.ts";

const key = (...keys: readonly string[]): readonly Step[] =>
  keys.map((name) => ({ do: "key", key: name }));
const press = (part: Part): readonly Step[] => [{ do: "press", part }];
const tabTo = (part: Part): readonly Step[] => [{ do: "tab-to", part }];
const type = (text: string): readonly Step[] => [{ do: "type", text }];

const rightPress = (part: Part): readonly Step[] => [
  { do: "right-press", part },
];
const hover = (part: Part): readonly Step[] => [{ do: "hover", part }];

const LEAVE: readonly Step[] = [{ do: "leave" }];
const wait = (seconds: number): readonly Step[] => [{ do: "wait", seconds }];
const DRAG: readonly Step[] = [{ do: "drag" }];
const SELECT_ALL = key("ControlOrMeta+A");

const fromOpen = (subject: Subject): readonly (readonly Step[])[] => [
  key("Enter"),
  key("Shift+Enter"),
  key("Escape"),
  key("Tab"),
  key("Shift+Tab"),
  key("ArrowDown", "Enter"),
  key("ArrowDown", "Space"),
  press("field"),
  ...(subject.popup === "dialog" ? [] : [press("option")]),
  press("blank"),
  press("send"),
  ...(subject.popup === "dialog" ? [press("layer")] : []),
  ...(subject.popup === "dialog" ? [DRAG] : []),
  ...[subject.text?.good, subject.text?.unreadable].flatMap((text) =>
    text === undefined ? [] : [[...type(text), ...key("Enter")]],
  ),
];

const openers = ({
  popup,
  opensOnRightPress,
  hover: opened,
}: Subject): readonly (readonly Step[])[] =>
  opensOnRightPress === true
    ? [
        rightPress("field"),
        [...tabTo("field"), ...key("ContextMenu")],
        [...tabTo("field"), ...key("Shift+F10")],
      ]
    : [
        press("field"),
        ...(opened === "popup" ? [hover("field")] : []),
        ...[
          "Enter",
          "Space",
          ...(popup === "dialog" ? [] : ["ArrowDown", "ArrowUp"]),
        ].map((name) => [...tabTo("field"), ...key(name)]),
      ];

const ownPartsOf = ({ parts }: Subject) =>
  Object.entries(parts.own ?? {}).map(
    ([name, { isInPopup = false, reachedBy, runsOut = false }]) => {
      const part = `own:${name}` as const;
      return {
        part,
        isInPopup,
        runsOut,
        reach:
          reachedBy === undefined
            ? tabTo(part)
            : [...tabTo("field"), ...key(...reachedBy)],
      };
    },
  );

const acting = (subject: Subject): readonly (readonly Step[])[] => {
  const parts = ownPartsOf(subject);
  const isCard = subject.hover !== undefined && subject.hover !== "popup";
  const [open = []] = isCard ? [hover("field")] : openers(subject);
  const openBeforeTab = isCard ? [] : open;
  const tabs = parts.filter(({ isInPopup }) => isInPopup).length + 1;
  return [
    ...parts.flatMap(({ part, isInPopup, reach }) => [
      [...(isInPopup ? open : []), ...press(part)],
      ...["Enter", "Space"].map((name) => [
        ...(isInPopup ? openBeforeTab : []),
        ...reach,
        ...key(name),
      ]),
    ]),
    ...[
      {
        part: "field" as const,
        isInPopup: false,
        runsOut: subject.parts.field[0]?.runsOut ?? false,
      },
      ...parts,
    ].flatMap(({ part, isInPopup, runsOut }) =>
      runsOut
        ? (["press", "Enter"] as const).map((by): readonly Step[] => [
            ...(isInPopup ? open : []),
            { do: "use-up", part, by },
          ])
        : [],
    ),
    ...(subject.popup === undefined || tabs === 1
      ? []
      : ["Tab", "Shift+Tab"].map((name) => [
          ...open,
          ...key(...Array.from({ length: tabs }, () => name)),
        ])),
  ];
};

const hovering = ({ popup }: Subject): readonly (readonly Step[])[] => [
  ...[
    LEAVE,
    [...hover("layer"), ...LEAVE],
    key("Escape"),
    [...key("Escape"), ...LEAVE],
    press("field"),
    [...press("field"), ...LEAVE],
    [...press("field"), ...press("field")],
    [...press("field"), ...key("Escape")],
    press("send"),
  ].map((next) => [...hover("field"), ...next]),
  [...press("note"), ...hover("field"), ...LEAVE],
  ...(popup === undefined
    ? [
        [],
        key("Tab"),
        key("Shift+Tab"),
        key("Escape"),
        key("Escape", "Tab"),
        key("Enter"),
        [...hover("field"), ...LEAVE],
      ].map((next) => [...tabTo("field"), ...next])
    : []),
];

const noticing = (
  subject: Subject,
  { seconds }: NonNullable<Subject["notice"]>,
): readonly (readonly Step[])[] => {
  const over = wait(seconds * 2);
  return [
    [...wait(seconds * 0.6), ...over],
    key("Escape"),
    [...hover("layer"), ...over, ...LEAVE, ...over],
    press("send"),
    [...press("field"), ...over],
    ...ownPartsOf(subject).map(({ part }) => [...tabTo(part), ...over]),
  ].map((next) => [...press("field"), ...next]);
};

const keying = (
  subject: Subject,
  keys: readonly string[],
): readonly (readonly Step[])[] => {
  const start =
    subject.popup === undefined ? tabTo("field") : openers(subject)[0];
  return keys.flatMap((name) => [
    [...(start ?? []), ...key(name)],
    [...(start ?? []), ...key(name, name)],
  ]);
};

const roving = (
  subject: Subject,
  { names, next, previous }: Roving,
): readonly (readonly Step[])[] => {
  const start =
    subject.popup === undefined
      ? tabTo("field")
      : subject.opensOnRightPress === true
        ? [...tabTo("field"), ...key("Shift+F10")]
        : [...tabTo("field"), ...key("Enter")];
  return [
    key(next, previous),
    key(previous),
    key("End", next, previous, "Home", previous),
    [...key(...names.slice(1).map(() => next)), ...key("Tab")],
  ].map((keys) => [...start, ...keys]);
};

const pulling = (
  subject: Subject,
  { part, to }: NonNullable<Subject["pullsClosed"]>,
): readonly (readonly Step[])[] =>
  (subject.popup === undefined
    ? [press("field")]
    : openers(subject).slice(0, 2)
  ).map((open) => [...open, { do: "pull", part, to }]);

const choosing = ({
  good,
  refused,
}: NonNullable<Subject["files"]>): readonly (readonly Step[])[] => {
  const choose = (...files: readonly string[]): Step => ({
    do: "choose",
    by: "press",
    files,
  });
  return [
    [choose(...good)],
    ...(["Enter", "Space"] as const).map((by): readonly Step[] => [
      { do: "choose", by, files: good },
    ]),
    ...(refused === undefined
      ? []
      : [[choose(refused)], [choose(...good), choose(refused)]]),
  ];
};

const toText = ({ search }: TextTrait): readonly Step[] =>
  search === undefined
    ? tabTo("field")
    : [...tabTo("field"), ...key("ArrowDown")];

const leaves: readonly (readonly Step[])[] = [
  key("Enter"),
  key("Enter", "Enter"),
  key("Shift+Enter"),
  key("Tab"),
  key("Escape"),
  key("Escape", "Enter"),
  key("ArrowUp", "Tab"),
  key("ArrowDown", "Enter"),
  press("send"),
  press("blank"),
  press("clear"),
];

const lettersOf = ({ chars = "xyz" }: TextTrait) => ({
  one: chars.slice(0, 1),
  three: chars.slice(0, 3),
});

const editing = (text: TextTrait): readonly (readonly Step[])[] => {
  const { one, three } = lettersOf(text);
  const { good, refused, unreadable } = text;
  const start = toText(text);
  const typed = [good, refused, unreadable, ""].flatMap((typing) =>
    typing === undefined
      ? []
      : leaves.map((leave) => [
          ...start,
          ...SELECT_ALL,
          ...(typing === "" ? key("Backspace") : type(typing)),
          ...leave,
        ]),
  );
  const carets = [
    [...start, ...type(" b1 ")],
    [...start, ...SELECT_ALL, ...type(good), ...key("Home"), ...type(one)],
    [
      ...start,
      ...SELECT_ALL,
      ...type(good),
      ...key("ArrowLeft"),
      ...type(three),
    ],
    [...start, ...type(good), ...SELECT_ALL, ...type(" b1 ")],
    [
      ...start,
      ...type(good),
      ...key("ArrowDown"),
      ...SELECT_ALL,
      ...type(three),
    ],
    [...start, ...type(good), ...key("ArrowDown", "ArrowLeft"), ...type(three)],
  ];
  return [...typed, ...carets];
};

const clearing = (subject: Subject): readonly (readonly Step[])[] =>
  [
    press("clear"),
    [...tabTo("clear"), ...key("Enter")],
    [...tabTo("clear"), ...key("Space")],
    [...press("field"), ...press("clear")],
  ].flatMap((clear) => [
    clear,
    ...(subject.text === undefined
      ? []
      : [[...clear, ...type(subject.text.good)]]),
    [...clear, ...key("Enter")],
    [...clear, ...key("Escape")],
  ]);

const picking = (subject: Subject): readonly (readonly Step[])[] => {
  const { text, value } = subject;
  const [open = []] = openers(subject);
  return [
    [
      ...open,
      ...press("option"),
      ...(holdsSeveral(value) ? [] : open),
      ...press("option"),
    ],
    ...(text === undefined
      ? []
      : [
          [
            ...toText(text),
            ...SELECT_ALL,
            ...type(text.good),
            ...press("option"),
          ],
        ]),
    [...open, ...press("option"), ...key("Escape", "Enter")],
    [
      ...tabTo("field"),
      ...key("ArrowDown", "ArrowDown", "Enter", "Enter", "Escape"),
    ],
  ];
};

const creating = (trait: TextTrait, text: string) => [
  [
    ...toText(trait),
    ...type(text),
    ...key("Enter"),
    ...SELECT_ALL,
    ...key("Backspace"),
    ...press("option"),
  ],
  [
    ...toText(trait),
    ...type(text),
    ...key("Enter", "Escape"),
    ...press("clear"),
    ...press("field"),
  ],
];

const decorating = ({
  text,
  decorations,
}: Subject): readonly (readonly Step[])[] =>
  decorations.flatMap((decoration) => {
    const toggle: Step = { do: "decorate", decoration };
    return [
      [...tabTo("field"), toggle, toggle],
      ...(text === undefined
        ? []
        : [
            [
              ...toText(text),
              ...SELECT_ALL,
              ...type(text.good),
              toggle,
              ...type(lettersOf(text).one),
              toggle,
            ],
          ]),
    ];
  });

const locking = (
  subject: Subject,
  place: Place,
): readonly (readonly Step[])[] => {
  const { text, popup, states } = subject;
  const readOnly: readonly Step[] = [{ do: "lock", to: "read-only" }];
  const disabled: readonly Step[] = [{ do: "lock", to: "disabled" }];
  const [open = tabTo("field")] =
    popup === undefined ? [] : openers(subject).slice(1);
  const typed =
    text === undefined
      ? []
      : [text.good, text.refused, text.unreadable, ""].flatMap((typing) =>
          typing === undefined
            ? []
            : [
                [
                  ...toText(text),
                  ...SELECT_ALL,
                  ...(typing === "" ? key("Backspace") : type(typing)),
                ],
              ],
        );
  const own = ownPartsOf(subject).flatMap(({ isInPopup, reach }) =>
    isInPopup ? [] : [reach],
  );
  if (place === "dialog") {
    return popup === undefined || !states.includes("disabled")
      ? []
      : [[...open, ...disabled]];
  }
  return [
    ...(states.includes("read-only")
      ? [
          [...open, ...readOnly, ...key("ArrowDown", "Enter")],
          ...typed.flatMap((start) => [
            [...start, ...readOnly],
            [...start, ...readOnly, ...key("Enter")],
          ]),
        ]
      : []),
    ...(states.includes("disabled")
      ? [
          ...[open, ...typed].map((start) => [...start, ...disabled]),
          ...[open, ...own].map((start) => [
            ...start,
            ...disabled,
            ...key("Enter"),
          ]),
        ]
      : []),
  ];
};

const stepping = ({ good }: TextTrait): readonly (readonly Step[])[] =>
  [press("field"), tabTo("field")].flatMap((start) =>
    [start, [...start, ...SELECT_ALL, ...type(good), ...key("Enter")]].flatMap(
      (held) =>
        ["ArrowUp", "ArrowDown"].flatMap((name) => [
          [...held, ...key(name)],
          [...held, ...key(name, name)],
        ]),
    ),
  );

const operating: readonly (readonly Step[])[] = [
  press("field"),
  tabTo("field"),
].flatMap((start) => [
  [...start, ...press("field")],
  ...[
    "Enter",
    "Space",
    "ArrowDown",
    "ArrowUp",
    "ArrowLeft",
    "ArrowRight",
    "Home",
    "End",
    "Escape",
    "Tab",
  ].flatMap((name) => [
    [...start, ...key(name)],
    [...start, ...key(name, name)],
  ]),
]);

const locked = (
  subject: Subject,
  place: Place,
): readonly (readonly Step[])[] => [
  ...ownPartsOf(subject)
    .filter(({ isInPopup }) => !isInPopup)
    .map(({ part }) => press(part)),
  ...(subject.files === undefined
    ? []
    : choosing({ good: subject.files.good }).slice(0, 1)),
  ...(place === "form" ? (subject.extra ?? []) : []),
  ...[press("field"), tabTo("field")].flatMap((start) => [
    ...["Enter", "Space", "ArrowDown", "ArrowUp", "Backspace", "Escape"].map(
      (name) => [...start, ...key(name)],
    ),
    [...start, ...key("ArrowDown", "Enter")],
    ...(subject.text === undefined
      ? []
      : [[...start, ...type(subject.text.good), ...key("Enter")]]),
    [...start, ...press("clear")],
  ]),
];

const stepsFor = (
  subject: Subject,
  variant: string,
  place: Place,
  state: State,
): readonly (readonly Step[])[] => {
  if (!isEditable(state)) return locked(subject, place);
  const { text, popup, extra = [] } = subject;
  return [
    ...(popup === undefined
      ? []
      : openers(subject).flatMap((open) =>
          fromOpen(subject).map((next) => [...open, ...next]),
        )),
    ...(text === undefined ? [] : editing(text)),
    ...(text === undefined || subject.value.steps === undefined
      ? []
      : stepping(text)),
    ...(text === undefined && popup === undefined ? operating : []),
    ...(subject.parts.clear !== undefined && state === "value"
      ? clearing(subject)
      : []),
    ...(popup === undefined || popup === "dialog" ? [] : picking(subject)),
    ...(text?.creates?.variant === variant && state === "empty"
      ? creating(text, text.creates.text)
      : []),
    ...acting(subject),
    ...(subject.hover === undefined ? [] : hovering(subject)),
    ...(subject.notice === undefined ? [] : noticing(subject, subject.notice)),
    ...(subject.roves === undefined ? [] : roving(subject, subject.roves)),
    ...(subject.pullsClosed === undefined
      ? []
      : pulling(subject, subject.pullsClosed)),
    ...(subject.files === undefined ? [] : choosing(subject.files)),
    ...decorating(subject),
    ...(subject.value.keys === undefined
      ? []
      : keying(subject, subject.value.keys)),
    ...(state === (subject.states.includes("value") ? "value" : "empty")
      ? locking(subject, place)
      : []),
    ...extra,
  ];
};

const placed = (place: Place, steps: readonly Step[]): readonly Step[] => {
  switch (place) {
    case "form": {
      return [...steps, ...press("send")];
    }
    case "dialog": {
      return [...press("opener"), ...steps, ...key("Escape", "Escape")];
    }
  }
};

export const journeysOf = (subject: Subject): readonly Journey[] => {
  const all = subject.variants.flatMap((variant) =>
    PLACES.flatMap((place) =>
      subject.states.flatMap((state) => [
        ...stepsFor(subject, variant, place, state).map((steps) => ({
          variant,
          place,
          state,
          steps: placed(place, steps),
        })),
        ...(place === "dialog" && state === subject.states[0]
          ? [
              {
                variant,
                place,
                state,
                steps: [...press("opener"), ...DRAG],
              },
            ]
          : []),
      ]),
    ),
  );
  const hasClear = subject.parts.clear !== undefined;
  return [
    ...new Map(
      all
        .filter(
          ({ steps }) =>
            hasClear || !steps.some((step) => isPress(step, "clear")),
        )
        .map((journey) => [describeJourney(subject, journey), journey]),
    ).values(),
  ];
};
