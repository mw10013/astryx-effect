# Behavior

Every field and control is judged by one set of rules (`rules.ts`), so a bug of a known kind can't sit in one port after it was fixed in another. A subject says what a port can do. `journeys.ts` builds the journeys from that, the page gives a snapshot after each step, and the rules judge the snapshots.

## Register a port

Everything goes in the port's own folder, `subjects/<Name>/`. If a port needs a change outside it, make that change in its own PR.

1. `subject.ts` exports `subject`, the port's traits. `trace.ts` documents each one.
   - Give the roles and names a user meets, never a class. Only `value.shownBy` takes a selector.
   - A group, such as a radio group, names every one of its controls in `field`, and needs `value.shownBy`: without it, `shown` is the first control's state.
   - `value.reads` is your own reading of what the field shows. Write it from what a user would think, not from the port's code.
   - List the port's `states`, its `variants` (props that change what the keys do) and its `decorations` (what the app can turn on around it).
   - A field with no text shows its ARIA state where `value.shownBy` is left out or finds nothing, so `shown` is `"false"` when no checkbox or radio is picked. `value.reads` takes that as nothing.
   - Stored values are strings: `"12"` for a number, `"on"` for a switch, a list of strings for several. `effect.ts` converts them.
   - If arrow keys step the value, say what each key stores in `value.steps`. If a row's name isn't what the field shows for it, say what it stands for in `value.picks`.
   - A field that drops characters as they are typed, such as a number field, lists the ones it takes in `text.chars`. The journeys then type those, and the rules expect the rest to be dropped. Its `unreadable` text must be one it lets a user type, or left out.
   - A step that finds nothing to act on fails. If that is on purpose, such as a clear button out of the Tab order, state it in `misses` with the reason.
   - A port that stores nothing takes `NO_VALUE`. A layer the app opens uses `field.isOpen` and `field.toggled` in `effect.ts`.
2. `effect.ts` exports `draw`, which draws the port from the field it gets, with `name: field.name`. Turn on each decoration when `field.decorations` has it.
3. `astryx.ts` does the same with Astryx. It is optional: add `"astryx"` to `sides` with it.
4. `known.ts` exports `known`, and `witnesses.ts` exports `witnesses`. Both start as `[]`.
5. Delete `pending/<Name>`.
6. Run `vp run behavior --only <Name>` until it passes.

A port no one can press, type in or focus gets `exempt/<Name>.md` with the reason instead.

## When a run fails

- **A rule is broken.** Watch the journey, then decide. If a user would call it wrong, it is a bug: fix it, or file an issue and declare it in `known.ts`. If not, the rule is wrong for every port: change it in its own PR.
- **A declared step passes.** The bug is fixed there, or the declaration is too wide.
- **A kind of violation has no witness.** Paste the journey the run prints into `witnesses.ts`. Keep it after the fix: `vp test run` drives it from then on.
- **There was nothing to press or Tab to** (`reached`). The part is gone in that variant, place and state, or its role or name in `subject.ts` is wrong.
- **An error on load.** It can't be declared. Fix it first.

A declaration can hide a new bug that brings the page to the same state before the step, or breaks the step with the same message. So make `when` say how the user got there, such as "just typed, and still in the field", and make `message` say exactly what goes wrong, down to the text left behind.

One bug hides others, so rerun the port after each fix. `.behavior/latest/traces.json` has the page after every step, and `--side both` shows where Astryx differs.

## What runs when

- `vp test run` checks that each port is a subject, exempt or pending, and drives the fixed set: for each subject, the fewest journeys that visit each setting and take each step where the field can be edited, is read-only and is disabled, and its witnesses.
- `vp run behavior --only <Name>` drives every journey of one port. Run it for each port a PR touches.
- `vp run behavior` drives everything. Run it before a release and after an Effect or Astryx upgrade.

## What no rule sees

- What a message says, or that one is missing: an error text, a hint, "No results".
- How many rows a list shows. The rules check the rows a journey picks, and that a query leaves no other row in its place.
- A row that stands for several values, such as "Select all", or a pick that stores half a range. `takes-effect` expects a pick to store, add or remove one value.
- Looks, which are parity's, and ARIA attributes past an element's role and name.
