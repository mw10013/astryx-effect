# Behavior

Every field and control is judged by one set of rules (`rules.ts`), so a bug of a known kind can't sit in one port after it was fixed in another. A subject says what a port can do. `journeys.ts` builds the journeys from that, the page gives a snapshot after each step, and the rules judge the snapshots.

## Register a port

Everything goes in the port's own folder, `subjects/<Name>/`. If a port needs a change outside it, make that change in its own PR.

1. `subject.ts` exports `subject`, the port's traits. `trace.ts` documents each one.
   - Give the roles and names a user meets, never a class. Only `value.shownBy` takes a selector.
   - A group, such as a radio group, names every one of its controls in `field`, and needs `value.shownBy`: without it, `shown` is the first control's state.
   - Of several equal buttons, such as a pager's or a toolbar's, `field` is the one that does the port's main job and is on at the start. The rest are `own`.
   - `value.reads` is your own reading of what the field shows. Write it from what a user would think, not from the port's code.
   - List the port's `states`, its `variants` (props that change what the keys do) and its `decorations` (what the app can turn on around it).
   - A field with no text shows its ARIA state where `value.shownBy` is left out or finds nothing, so `shown` is `"false"` when no checkbox or radio is picked. `value.reads` takes that as nothing.
   - Stored values are strings: `"12"` for a number, `"on"` for a switch, a list of strings for several. `effect.ts` converts them.
   - A port that is never empty, such as a pager, leaves `empty` out of `states`, and its `value.none` is a value it never holds: `null`.
   - If arrow keys step the value, list them in `value.keys` and say what each stores in `value.steps`. If a row's name isn't what the field shows for it, say what it stands for in `value.picks`.
   - A field that drops characters as they are typed, such as a number field, lists the ones it takes in `text.chars`. The journeys then type those, and the rules expect the rest to be dropped. Its `unreadable` text must be one it lets a user type, or left out.
   - Hidden controls: where the control is visually hidden and a box around it takes the mouse, such as a card's, give the box's texts in `pressedOn`.
   - Actions: list each part that does something in the app in `acts`, with `option` for menu rows, and call `field.did` from `effect.ts` with the part, or the row's name. The page records a link a user follows, so a link calls nothing. The kit's menu emits `Picked` for a row that is a link too, so skip those rows in `effect.ts`.
   - Its own controls: name each in `own`, with `isInPopup` for one in a popup, card or notice. Its journeys press it, and Tab to it for Enter and Space. Where arrow keys and not Tab get there, list them in `reachedBy`.
   - Say what each control does, or the run fails: it does something in the app (`acts`), sets the value (`value.steps`) or closes the layer it is in (`closes`).
   - A button that turns off once used enough, such as Next on the last page, says `runsOut`. Its journeys use it until it does.
   - A tooltip on one of the port's own buttons needs nothing said. `hover` is for what hovering the `field` opens.
   - Hover: `hover` says what hovering opens. Say `hover: { text }` for a tooltip or card, with `pins` where a press keeps it open, and `"popup"` for a menu. The page's clock then runs a second after each step, so every delay is over.
   - A menu the right button opens takes `opensOnRightPress`.
   - One Tab stop for several controls, or a menu's rows: `roves` names them in order, with the keys. `loops` says what happens past the last.
   - A drag that closes a popup or notice: `pullsClosed`. A drag that sets a value: a `pull` step in `extra`, and its value in `value.steps`.
   - `value.steps` also covers a press, Enter and Space, on the field or an `own` part, for a switch, a calendar's day or a "Select all". For a press the part is `step.part`, and for a key it is `before.focus.on`. Its `cause` holds the steps `done` and the page `seen` before each, so a range can find its start.
   - A value picked in two steps, such as a range: give `value.halfPickedBy` the selector of what the port draws in between, and return `HALF_PICKED` from `value.steps` for the first. Escape then drops the half before it closes a layer.
   - A port with no form name, such as tabs, says `value.isUnposted`.
   - A port that holds another kind of value in another mode is one subject for each: `Slider` and `Slider.range`. `--only Slider` runs both.
   - Files: `files`. Messages that leave by themselves: `notice`, with the `seconds` its docs give. Variants to draw at a phone's width: `phoneVariants`.
   - `isUnposted`, `stayingVariants` and `misses` tell a rule to expect less. Check each against the port's docs first: on a port that is broken in just that way, they hide the bug.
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
- **A rule stayed silent** (`no rule judged …`). `subject.ts` names a part, a key, a row or a trait, and no step got a rule to judge it. Either a trait is missing that says what it does, or its name is wrong, or no journey reaches it: add `reachedBy`, or steps in `extra`.
- **A part is disabled here** (`reached`). If using it turns it off, say `runsOut`.
- **`vp test run` doesn't show a journey.** Each one shows a violation, or gets a rule to judge something, that the fixed set doesn't. Paste them into `witnesses.ts`, and keep them after a fix.
- **The app locked the field.** From that step on, the rules take the field as read-only or disabled, and a declaration's `when` reads it as `state`.
- **There was nothing to press or Tab to** (`reached`). The part is gone in that variant, place and state, or its role or name in `subject.ts` is wrong.
- **An error on load.** It can't be declared. Fix it first.

A declaration can hide a new bug that brings the page to the same state before the step, or breaks the step with the same message. So make `when` say how the user got there, such as "just typed, and still in the field", and make `message` say exactly what goes wrong, down to the text left behind.

One bug hides others, so rerun the port after each fix. `.behavior/latest/traces.json` has the page after every step, and `--side both` shows where Astryx differs.

## What runs when

- `vp test run` checks that each port is a subject, exempt or pending, and drives the fixed set: for each subject, the fewest journeys that visit each setting, take each step where the field can be edited, and press, hover, drag or Tab to each part where it can be edited, is read-only and is disabled, and its witnesses. It leaves out most keys pressed in a read-only or disabled field, which the next command drives.
- `vp run behavior --only <Name>` drives every journey of one port. Run it for each port a PR touches.
- `vp run behavior` drives everything. Run it before a release and after an Effect or Astryx upgrade.

## What no rule sees

- What a message says, or that one is missing: an error text, a hint, "No results".
- How many rows a list shows. The rules check the rows a journey picks, and that a query leaves no other row in its place.
- A popup's row that stands for several values. `takes-effect` expects a pick to store, add or remove one value.
- A finger. Every press, swipe and drag is the mouse's, so a long press or a port that acts on touch alone needs its own test.
- A key or press before a hover delay is over, since a hover subject's clock runs a second after each step. A press right after the mouse arrives is seen.
- A drag of a file onto a field, scrolling, and resizing by a handle. Give the port a DOM test.
- A key held with Shift or Ctrl that changes what a press does, such as a table's second sort.
- Typing to find a menu row, and submenus, which no port draws. A port that adds one can put its steps in `extra`.
- What the mouse finds in a chart away from its middle. A subject names parts by role, and a chart's points have none.
- Looks, which are parity's, and ARIA attributes past an element's role and name.
