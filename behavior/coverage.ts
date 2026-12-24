const IMPORT = /^import (?<type>type )?(?:[^;]*? from )?"(?<from>[^"]+)";$/gmsu;
const ACTS = /\.on\(|\bh\.(?:a|button|input|select|textarea)\b|tabindex/iu;

export const portsIn = (
  sources: ReadonlyMap<string, string>,
): readonly string[] => {
  const acting = new Set<string>();
  const imports = new Map<string, readonly string[]>();
  for (const [file, source] of sources) {
    const from = [...source.matchAll(IMPORT)].flatMap(({ groups }) =>
      groups?.from === undefined || groups.type !== undefined
        ? []
        : [groups.from],
    );
    imports.set(file, from);
    if (
      ACTS.test(source) ||
      from.some((name) => name.startsWith("effect/ui/kit/"))
    ) {
      acting.add(file);
    }
  }
  for (let size = -1; size !== acting.size;) {
    size = acting.size;
    for (const [file, from] of imports) {
      if (from.some((name) => acting.has(name.replace("./", "")))) {
        acting.add(file);
      }
    }
  }
  return [...acting]
    .filter((file) => /^[A-Z]/u.test(file) && !file.endsWith(".test.ts"))
    .map((file) => file.replace(/\.ts$/u, ""))
    .toSorted();
};

export interface Coverage {
  readonly ports: readonly string[];
  readonly subjects: readonly string[];
  readonly exempt: ReadonlyMap<string, string>;
  readonly pending: readonly string[];
}

/** `Slider.range` is a subject of the port `Slider`. */
export const portOf = (subject: string) => subject.replace(/\..*$/u, "");

export const coverageProblems = ({
  ports,
  subjects,
  exempt,
  pending,
}: Coverage): readonly string[] => {
  const lists = {
    "behavior/subjects": [...new Set(subjects.map(portOf))],
    "behavior/exempt": [...exempt.keys()],
    "behavior/pending": pending,
  };
  const names = new Set([...ports, ...Object.values(lists).flat()]);
  return [...names].toSorted().flatMap((name) => {
    const on = Object.entries(lists).flatMap(([list, held]) =>
      held.includes(name) ? [list] : [],
    );
    if (!ports.includes(name)) {
      return [`${name} is in ${on.join(" and ")}, but src/ has no such port`];
    }
    if (on.length === 0) {
      return [
        `${name} has no behavior subject. Add behavior/subjects/${name}/, or behavior/exempt/${name}.md with the reason`,
      ];
    }
    if (on.length > 1) {
      return [`${name} is in ${on.join(" and ")}. Keep one`];
    }
    return exempt.get(name)?.trim() === ""
      ? [`behavior/exempt/${name}.md gives no reason`]
      : [];
  });
};
