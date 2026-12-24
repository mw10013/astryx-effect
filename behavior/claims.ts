import { judgedIn } from "./rules.ts";
import type { PartName, Subject, Trace } from "./trace.ts";

const USES: Readonly<Record<string, readonly string[]>> = {
  button: ["press", "Enter", "Space"],
  link: ["press", "Enter"],
  checkbox: ["press", "Space"],
  switch: ["press", "Space"],
};

const usesOf = (part: string, { role, runsOut }: PartName) => [
  ...(USES[role]?.map((by) => `${by} on ${part}`) ?? [part]),
  ...(runsOut === true ? [`${part} runs out`] : []),
];

const fieldClaims = (subject: Subject): readonly string[] => {
  const { parts, text, opensOnRightPress } = subject;
  const [name] = parts.field;
  if (name === undefined || (text !== undefined && text.search === undefined)) {
    return [];
  }
  return opensOnRightPress === true
    ? ["right-press", "ContextMenu", "Shift+F10"].map((by) => `${by} on field`)
    : usesOf("field", name);
};

const hoverClaims = ({ hover }: Subject): readonly string[] =>
  hover === undefined
    ? []
    : [
        "hover opens the layer",
        "the layer takes the mouse",
        "leaving closes the layer",
        ...(hover === "popup" ? [] : ["focus opens the layer"]),
        ...(hover !== "popup" && hover.pins === true
          ? ["a pinned layer stays"]
          : []),
      ];

const rovingClaims = ({ roves }: Subject): readonly string[] =>
  roves === undefined
    ? []
    : [
        ...roves.names.map((name) => `focus on ${JSON.stringify(name)}`),
        ...[roves.next, roves.previous, "Home", "End"].map(
          (key) => `${key} moves focus`,
        ),
      ];

export const claimsOf = (subject: Subject): readonly string[] => {
  const { parts, popup, value, files, notice, pullsClosed } = subject;
  return [
    ...new Set([
      ...fieldClaims(subject),
      ...Object.entries(parts.own ?? {}).flatMap(([name, part]) =>
        usesOf(`own:${name}`, part),
      ),
      ...(parts.clear === undefined ? [] : ["clear"]),
      ...(subject.acts ?? []).map((part) =>
        part === "option" ? "press on option" : part,
      ),
      ...(popup === undefined || popup === "dialog"
        ? []
        : ["press on option", "Enter on option"]),
      ...(value.keys ?? []).map((key) => `${key} sets the value`),
      ...(value.halfPickedBy === undefined
        ? []
        : ["Escape drops a value half picked"]),
      ...rovingClaims(subject),
      ...hoverClaims(subject),
      ...(notice === undefined
        ? []
        : [
            "a notice stays for its time",
            "a notice in use stays",
            "a notice leaves",
          ]),
      ...(pullsClosed === undefined
        ? []
        : [`pull ${pullsClosed.part} ${pullsClosed.to}`]),
      ...(files === undefined ? [] : ["a good file"]),
      ...(files?.refused === undefined ? [] : ["a refused file"]),
      ...(subject.stayingVariants ?? []).map(
        (variant) => `${variant} stays open`,
      ),
      ...(subject.misses ?? []).map(({ why }) => `missed: ${why}`),
    ]),
  ];
};

export const silencesIn = (
  subject: Subject,
  traces: readonly Trace[],
): readonly string[] => {
  const proved = new Set(traces.flatMap((trace) => judgedIn(trace)));
  return claimsOf(subject)
    .filter((claim) => !proved.has(claim))
    .map(
      (claim) =>
        `${subject.name}: no rule judged "${claim}", which subject.ts names. See "A rule stayed silent" in behavior/README.md`,
    );
};
