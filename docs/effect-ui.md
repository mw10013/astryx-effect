# Effect UI for port authors

A port puts Astryx's look on a headless component from Effect UI's kit. The kit owns behavior. This page is the reference that every port is written and judged against.

Citations are paths from the root of the Effect checkout at commit `41ae3ce37fa43400c9ec758dfaaaa07ee7708e82` (Effect 4.2.2). To find the checkout, run `vp dlx --config.minimum-release-age-exclude=@mw10013/rigging -s --package @mw10013/rigging@latest rigging refs path effect`. It prints `packages/effect`, two folders below the root. Paths that start with `src/` are in this repo.

## Patterns

### Who owns what

- Each value has one owner. If the caller sets the value or can refuse a change, it is a prop. If nobody outside decides it, it is in the component's Model. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:11-16`
- Do not copy a controlled prop into a Model. The two copies drift apart. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:41-44`
- Kit components are controlled. The Model above them holds `open` and `value`, and the kit only asks for changes. `ai-docs/src/90_ui/11_kit/10_dialog-form.ts:30-32`
- A port may be that Model for a value that nobody outside decides, such as `open` or the shown month. It then grants every request. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:13-14`
- A close event is a request. The app can refuse it by not changing `open`, and can decide by its `reason`. `ai-docs/src/90_ui/11_kit/10_dialog-form.ts:39-45`
- A text field keeps the draft while the user types, and the app keeps the value. `TimeField` sends `Committed` on blur or Enter. `packages/effect/src/ui/kit/TimeField.ts:2-5`, `packages/effect/src/ui/kit/TimeField.ts:61-65`
- `NumberField` sends `Updated` while the user types and `Committed` when they finish. An app that refuses a change does not store it. The typed text stays until blur, and then the field shows the stored value. `packages/effect/src/ui/kit/NumberField.ts:116-126`
- A port may choose the value or default of one of the kit's own props, such as `closeOnClick`, if the caller can set it. That is not an override. `packages/effect/src/ui/kit/Menu.ts:46-47`
- Set `restore: false` on a component whose Model holds focus, hover or a measurement. Otherwise Back brings back a state that the page no longer has. `packages/effect/src/ui/Component.ts:3929-3931`
- A parent can only pass props to a child. Do not pass a counter prop that means "do it again". `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:95-100`

### View function or component

- Some kit modules, such as `Switch`, are view functions. They take no `key`, and their event is an option that returns the caller's message. `ai-docs/src/90_ui/11_kit/20_styled-wrappers.ts:14-16`
- The others are headless components, because they need an instance. State is one reason, but an empty Model can still need one: `Progress` makes an id with it, and `Checkbox` reads its group and reports to it. `packages/effect/src/ui/kit/Progress.ts:192-206`, `packages/effect/src/ui/kit/Checkbox.ts:7-9`
- Wrap either kind in a plain function of `h` when the port adds only markup, styles and fixed props. Around a headless component, the function takes `View.Child.Options` and passes on `key`, `props` and `onEmit`. Passing on `onFailure` and `fallback` is optional, and no port does it. Two calls under one parent each need a stable `key`. `packages/effect/src/ui/kit/AlertDialog.ts:190-218`, `ai-docs/src/90_ui/11_kit/20_styled-wrappers.ts:35-37`
- Write a component when the port needs a Model or a command of its own. A view function cannot hold either. `ai-docs/src/90_ui/01_basics/60_view-functions.ts:74-77`
- `onEmit` is a callback or a record with a handler for every tag. A handler returns `undefined` to ignore an event. A port that adds to the caller's `onEmit` handles both forms. `packages/effect/src/ui/View.ts:390-396`
- A `make…` factory creates a new component at each call. Call it once, at module level. `packages/effect/src/ui/kit/Select.ts:1356-1358`
- A view function returns its decorated root builder, so the caller can chain attributes and children onto it. `ai-docs/src/90_ui/01_basics/60_view-functions.ts:16-20`
- A port component that draws a glyph, an indicator or a popup lists `reads: scopeReads` and draws with `scoped(h)`. Without it, the parts it draws miss the `Theme` and the `LayerProvider` around it. `src/scope.ts`
- A popup's `collisionPadding` is `layerGutter(scopeOf(h))`, which adds the `LayerProvider`'s inset to Astryx's gutter. Where callers can set it, pass theirs as the second argument, after the spread of their props. `src/internal.ts`
- To keep the kit's call shape, write a headless component that returns `p.child(Kit, …)`, and decorate the parts with `p.part(base, decorate)`. It has a `null` Model and emits the kit's events unchanged. `ai-docs/src/90_ui/11_kit/20_styled-wrappers.ts:60-88`

  ```ts
  parts: (p) =>
    p.child(Dialog, {
      props: p.props,
      onEmit: (event) => event,
      parts: (dialog) => ({
        ...dialog,
        popup: p.part(dialog.popup, (b) => b.class("dialog-popup")),
      }),
    }),
  ```

- `p.part` keeps the base part's signature. If the base part returns `undefined`, as a closed popup's does, the new part does too. `packages/effect/src/ui/Component.ts:1938-1947`
- A wrapper only adds restrictions. `disabled(false)` in a decorated part undoes the caller's `disabled(true)`. `ai-docs/src/90_ui/03_headless/20_composing-headless-components.ts:63-66`
- A part returns a builder, so one kit part can be the element of another kit call, and both apply to one element. `ai-docs/src/90_ui/11_kit/10_dialog-form.ts:84-90`, `packages/effect/src/ui/kit/Field.ts:30-34`

### Children and the services they need

- Pass content straight to `.children`. It drops `false`, `null`, `undefined` and empty text, and flattens arrays. Do not spread a builder. `packages/effect/src/ui/View.ts:15-18`, `packages/effect/src/ui/View.ts:487-490`
- Type a slot as `View.Input<M, R>`, with `R = never` on the port, and carry `R` in the result, as in `ElementOf<M, "div", R>`. `View.Input<M>` rejects content that needs a service. `packages/effect/src/ui/View.ts:434-439`
- One `R` that several slots share does not infer two different services. The caller writes the type arguments, as in `Table<never, Row, SaveCount | ClearCounts>(h, …)`. `src/render.test.ts`
- Type a function that draws children as `View.Children<M, R>`, as `FormLayout` and `InputGroup` do. An option annotated as plain `View.Children<M>` loses the services. `packages/effect/src/ui/View.ts:474-475`, `src/FormLayout.ts`
- Effect's guide uses `C extends View.Children<M> = []` instead, which infers a different service for each child. It is safe only if no child leaves its own `R` to be inferred. A `Link`, a `Table` or the kit's `Button` with no service content becomes `any` there, and `any` hides a missing service. `ai-docs/src/90_ui/01_basics/60_view-functions.ts:23-32`
- Declare a port's result with `ElementOf`, or with `View.Child<M, Types.NoInfer<R>>` around a kit component. Otherwise a port with no service content gets `unknown` in an array literal of children, and the app does not compile. Ports that do not declare it, such as `Link` and `Layout`, and the kit's own `Button`, still do this. Pass those as separate arguments. TypeScript's own `NoInfer` does not work, because it seals a union of services. `packages/effect/src/Types.ts:596`, `src/internal.ts`
- Let an optional part decide when it draws, as in `dialog.portal(h.div)?.children(…)`. Do not test `open`: a dialog that is closing, or kept mounted, still draws. `packages/effect/src/ui/kit/Dialog.ts:30-34`, `packages/effect/src/ui/kit/Dialog.ts:1530`
- Draw the rows that the kit hands back, such as `combobox.items`, and look up richer content by id. `packages/effect/src/ui/kit/Combobox.ts:13-14`, `packages/effect/src/ui/Component.ts:1691-1693`

### Ids and keys

- For an id that the kit does not make, use `h.id(name, key)`. The same instance, name and key always give the same id, on the server and in the browser. `packages/effect/src/ui/View.ts:1342-1348`
- Give each repeated target its own stable key: the caller's `key`, then the row's value. Two fields can have the same label, so a label is only the fallback. `packages/effect/src/ui/kit/Tabs.ts:945-946`, `src/fieldParts.ts`
- If the name is a string, set `aria-label`. It needs no id. `src/List.ts`, `src/SideNavSection.ts`
- Two children of one component with the same key under one parent fail that parent's render. Wrapping each in its own element does not help. `packages/effect/test/ui/DuplicatePaths.test.ts:76-96`

### What a part writes

- A part's attributes are written over the ones the consumer set before it. Token lists, such as classes and `aria-describedby`, are added together. `packages/effect/src/ui/View.ts:1141-1147`, `packages/effect/test/ui/Headless.test.ts:372`
- A part also removes the attributes that its state leaves out. Attributes that it does not manage stay the consumer's. `packages/effect/src/ui/kit/Field.ts:321-329`, `packages/effect/test/ui/Headless.test.ts:380`
- An attribute chained after a part replaces the part's attribute, and the consumer answers for the result. Leave the control's `id` to `Field`, because the label points at it. `packages/effect/src/ui/kit/Field.ts:331-333`
- `Button`, `Input` and `Switch` write their own attributes when the element is built, so theirs win even over later ones. `packages/effect/src/ui/kit/Button.ts:141-147`, `packages/effect/src/ui/kit/Input.ts:119-128`, `packages/effect/src/ui/kit/Switch.ts:231-238`
- Each module lists the attributes that its parts write. `Dialog`'s list is one example. `packages/effect/src/ui/kit/Dialog.ts:1402-1420`
- A part cannot set an element's `key`, and a `decorate` function cannot apply another part. `packages/effect/src/ui/View.ts:1181-1186`

### Handlers

- When an event fires, every layer's handler runs. The deepest headless owner runs first and the consumer runs last, so a port cannot run before the kit or stop it. `packages/effect/src/ui/Component.ts:1666-1669`, `packages/effect/test/ui/Headless.test.ts:319`
- `preventDefault: true` cancels the browser's default only if that layer's handler returned a message. `preventDefault: "always"` from any layer cancels it. Two layers that set any other option for one event fail the render. `packages/effect/src/ui/Component.ts:1669-1672`
- An event goes only to the innermost element that has a handler for it. A `keydown` handler on a container misses keys that a control inside it handles. `packages/effect/src/ui/View.ts:138-140`, `packages/effect/src/ui/kit/Checkbox.ts:69-73`
- Handle keys on the part that has focus, not on a container around it. `packages/effect/src/ui/Component.ts:1672-1673`
- Do not add a `focusin` or `focusout` handler between a `Field` group and its controls. It hides those events from the field. `packages/effect/src/ui/kit/Field.ts:107-112`
- With `onPress` or `focusableWhenDisabled`, `Button` throws if the caller adds its own click handler. Pass the message as `onPress`. `packages/effect/src/ui/kit/Button.ts:149-154`

### Field and validation

- `Field` owns the label, the ids, `aria-invalid`, the description and the error. No one writes an id by hand. `packages/effect/src/ui/kit/Field.ts:2-6`
- The app decides whether a value is valid. It validates in `update`, passes `invalid`, and supplies the message as the error's children. `packages/effect/src/ui/kit/Field.ts:50-55`
- Rules such as opening hours belong to the app and its `Field`. `TimeField` never writes `aria-invalid` or `id`. `packages/effect/src/ui/kit/TimeField.ts:39-43`
- Choose one of three shapes. Use `control` with `label` for one control, `group` with `member` and `legend` for several, and `focusWithin` with `member` for a control whose focus moves into a popup. `packages/effect/src/ui/kit/Field.ts:36-48`
- With `focusWithin`, the control's own label part names it. Do not draw `field.label`. `DatePicker` has no label part: give its input an `id` and draw a `<label for>`, or set `aria-label`. `packages/effect/src/ui/kit/Field.ts:102-105`, `packages/effect/src/ui/kit/DatePicker.ts:60-61`
- If you draw a description, pass `described`. Draw `error` in every field that can be invalid. `packages/effect/src/ui/kit/Field.ts:80-85`
- A disabled field disables its control, but the control's other parts do not know. Pass `disabled: field.disabled` to them. `packages/effect/src/ui/kit/Field.ts:87-89`

### Styling

- `.class` adds to the classes, and `.style` replaces the whole inline style. Merge the declarations first, as `withStyleX` does, and call `.style` once. `packages/effect/src/ui/html/Html.ts:1162-1166`, `packages/effect/src/ui/html/Html.ts:1211-1212`
- Style state from the data attributes that the parts write. Do not change classes with the Model. `ai-docs/src/90_ui/11_kit/20_styled-wrappers.ts:90-98`
- Most state attributes are present with an empty value or absent. A few, such as `data-side`, hold a value. Each module lists its own. `packages/effect/src/ui/kit/Select.ts:71-91`
- Write enter and exit transitions on the popup with `data-starting-style` and `data-ending-style`. The kit waits for the popup's own transitions before it closes, and `holdExit` covers an exit that it cannot see. `packages/effect/src/ui/kit/Dialog.ts:62-70`
- The kit places popups by writing on the positioner. Reset the browser's popover box there, and put the look on the popup inside it. `packages/effect/src/ui/kit/Tooltip.ts:40-50`
- If markup, not style, depends on the state, read the booleans that the parts give, such as `field.focused`. `packages/effect/src/ui/kit/Field.ts:318-319`

### Focus

- `Dialog` moves focus in when it opens, and back to the trigger when it closes. `initialFocus` and `finalFocus` change the targets. `packages/effect/src/ui/kit/Dialog.ts:81-95`
- If the focused element disappears inside a dialog, the dialog moves focus to its popup. `packages/effect/src/ui/kit/Dialog.ts:87`
- For a button that turns off while it has focus, pass `focusableWhenDisabled`. It then uses `aria-disabled` and stays in the tab order. `packages/effect/src/ui/kit/Button.ts:26-28`, `packages/effect/src/ui/kit/Button.ts:35-38`
- Changing `required` on a `Switch` or `Checkbox` rebuilds the button and loses its focus. `packages/effect/src/ui/kit/Switch.ts:16-18`, `packages/effect/src/ui/kit/Checkbox.ts:24-27`
- Key an element when a conditional sibling before it has the same tag. Otherwise it can take that sibling's node, and a control in it loses focus. `packages/effect/src/ui/View.ts:17-19`
- Changing a component's `key` replaces its Model and its elements, and focus is lost with them. `ai-docs/src/90_ui/05_state/20_resetting-a-draft.ts:22-27`

### Dismissal and nested overlays

- Open layers share one stack. Only the topmost layer that accepts a reason gets the request, and a refused request does not go to the layer below. `packages/effect/src/ui/kit/Dismissal.ts:2-19`
- An open `Tooltip`, `PreviewCard`, `NavigationMenu` or root `Menu` takes Escape before the dialog around it. These join the stack for Escape only. `packages/effect/src/ui/kit/Dismissal.ts:13-15`
- A layer ignores an Escape that something already cancelled. `packages/effect/src/ui/kit/Dismissal.ts:23-24`
- `modal` decides whether a press outside a list closes only the list. It is true by default for `Select` and `Menu`, and false for `Combobox`. `packages/effect/src/ui/kit/Select.ts:422-424`, `packages/effect/src/ui/kit/Menu.ts:512-515`, `packages/effect/src/ui/kit/Combobox.ts:508-511`
- A custom layer joins the stack with `Dismissal.TrackDismissal`. It still handles its own focus. `packages/effect/src/ui/kit/Dismissal.ts:2-5`

### Forms

- Pass `name` to the kit component. It draws a hidden input that holds the value, and the visible input has no `name`. A disabled field submits nothing. `packages/effect/src/ui/kit/TimeField.ts:69-71`, `packages/effect/src/ui/kit/NumberField.ts:130-135`
- `Form` does not validate. It writes `novalidate`, sends `Submitted`, and then focuses the first control with `aria-invalid="true"`. `packages/effect/src/ui/kit/Form.ts:31-35`, `packages/effect/src/ui/kit/Form.ts:42-51`
- `Button` has `type="button"` by default. Pass `type: "submit"` for a submit button. `packages/effect/src/ui/kit/Button.ts:46-48`
- In a `Combobox` with nothing highlighted, Enter closes the list and also submits the form. With `autoHighlight`, typing highlights the first match, so Enter picks it. `packages/effect/src/ui/kit/Combobox.ts:126-128`, `packages/effect/src/ui/kit/Combobox.ts:481-482`
- In a `Combobox`, Space picks the highlighted item while the input is empty. Escape on a closed one clears the text and the value. `packages/effect/src/ui/kit/Combobox.ts:128-130`
- `NumberField` keeps the value within `min` and `max` while it shows the text as typed, unless `allowOutOfRange` is set. `packages/effect/src/ui/kit/NumberField.ts:123-126`
- In a `TimeField`, Enter commits the text. Text that does not parse stays in the input and commits nothing. `packages/effect/src/ui/kit/TimeField.ts:55-57`
- Disabled means the control ignores the user. Read-only means the user can focus and browse but cannot change the value. A read-only `Combobox`, `Select` or `DatePicker` still opens. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:51-54`, `packages/effect/src/ui/kit/Combobox.ts:499-500`, `packages/effect/src/ui/kit/Select.ts:418-419`, `packages/effect/src/ui/kit/DatePicker.ts:205-206`

### What the kit leaves out

| The kit does not                                   | Do this instead                                                         | Source                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------- |
| Take a filter function in `Combobox`               | Pass `filteredItems`, or `filter: "none"` with items already filtered   | `packages/effect/src/ui/kit/Combobox.ts:160-165`   |
| Read a menu's items from the elements              | List them in `items`                                                    | `packages/effect/src/ui/kit/Menu.ts:157-161`       |
| Keep a popover's `open` or carry a payload         | Keep `open` and `triggerId` in the consumer's Model                     | `packages/effect/src/ui/kit/Popover.ts:159-160`    |
| Apply `unavailable` to a typed date                | Check it in the app, and show it with `Field`                           | `packages/effect/src/ui/kit/DatePicker.ts:197-200` |
| Name an `Input`                                    | Use `Field`, a `<label>` or `aria-label`                                | `packages/effect/src/ui/kit/Input.ts:16-19`        |
| Read a tooltip to screen readers                   | Name the trigger. Use `describesTrigger` for text that adds to the name | `packages/effect/src/ui/kit/Tooltip.ts:16-22`      |
| Focus an error that arrives after the submit       | Run `FormFocusInvalid` from the `update` that records the error         | `packages/effect/src/ui/kit/Form.ts:69-72`         |
| Start a mouse swipe from a drawer's `content` part | Put text in `content`, or set `data-swipe-ignore`                       | `packages/effect/src/ui/kit/Drawer.ts:40-46`       |

### Testing a port

- Write mostly Stories for `update` and Scenes for the view, and a few Plays for the mounted tree. `ai-docs/src/90_ui/10_testing/index.md:6-8`
- The headless component's own tests cover its keyboard and highlight. Do not repeat them in a wrapper. `ai-docs/src/90_ui/10_testing/70_headless.ts:22-24`
- A Scene of a wrapper does not run the kit's `update`. Use a Play to test each event that the port maps and each prop that it passes back. `ai-docs/src/90_ui/10_testing/70_headless.ts:37-40`
- A Play on `TestHost` has no real document and does not run mounts, so an open `Dialog` there does not handle Escape or most outside presses. Test those, and layout, in a real browser. `packages/effect/src/ui/testing/TestHost.ts:5-8`, `packages/effect/src/ui/kit/Dialog.ts:1422-1425`

### Before adding code to a port

Ask these in order, and stop at the first yes.

1. Does the kit already do it? Read the module's JSDoc and tests, and try the kit alone in a browser. If it does, add nothing.
2. Is there a prop for it, such as `modal`, `autoHighlight`, `focusableWhenDisabled` or `finalFocus`? Pass the prop.
3. Is there a part for it that the port does not draw, such as `drawer.content`? Draw the part.
4. Is there an event for it, with a `reason`? Let the app decide in its `update`.
5. Is it only a look? Style it from a data attribute.
6. Is it a rule about which values are allowed? It belongs to the app and its `Field`.
7. Did the port's own code cause the problem? Remove or correct that code.
8. Does the kit behave this way alone? Leave the port as it is, and report the behavior. Do not override it.

## Table

The kit has no table, so `src/tableBehavior.ts` is a headless component in the kit's shape, and `src/Table.ts` puts the look on it.

- Each Astryx plugin is one prop, named after the plugin. A prop holds the value and its callback together, so a feature cannot be half wired.
- `src/tableRows.ts` makes one list of rows: groups, then items with their trees, then open panels. Focus order, stripes, `aria-*` counts, windowing and row numbers all read that list. A feature that changes which rows show belongs there, not in the drawing code.
- `src/tableColumns.ts` does the same for columns. The header, the pinned offsets and the table's minimum width read one width per column.
- A resize drag writes CSS variables on the `<table>`, and only its end sends a message. Effect UI keeps styles that a mount sets through later renders.
- The kit's `contextTrigger` is a `<div>`, so all rows share one menu around the table. A press or a focus aims it at a row before it opens. Effect UI hears events on `document` in the capture phase, so a listener that must run first goes on `window`.
- `row` goes on an element before `VirtualList`'s `item` part. `item` clears the set attributes of a `<tr>`, and `forward` hooks run last set first. `packages/effect/src/ui/View.ts`
- Grid keys and presses come from a mount's own listeners. A `Stream.fromEventListener` runs after the event has been dispatched, so its `preventDefault` is too late.
- Only `VirtualList` scrolls a windowed row into view. A second `scrollIntoView` fights it.
- In grid mode one row is the tab stop, and the controls in rows leave the tab order. The mount writes their `tabindex`, so a cell's content needs no change.

## Symptoms from the overnight run

These come from the 52 issues of the overnight run and its undone pull requests. "Kit" means that it shows in the kit alone, and "documented" means that the kit's JSDoc describes it.

| Component                                       | What a user does and sees                                                                                                                                       | Issue               | Origin                                                          |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------- |
| Selector, MultiSelector with search             | Presses Enter on the empty, closed selector. The list does not stay open.                                                                                       | #224, #331          | Kit                                                             |
| DateRangeInput                                  | Picks one day, or a range shorter than the app wants. The field accepts it.                                                                                     | #231                | The app's rule, shown with `props.invalid` and `error`          |
| DateInput                                       | Types a date that the calendar shows as unavailable. The field accepts it.                                                                                      | #235                | Kit, documented                                                 |
| MultiSelector, Tokenizer, Typeahead             | Types text and presses Enter with no row highlighted. The list closes and the form around it submits.                                                           | #243, #249, #256    | Kit, documented                                                 |
| Date and time inputs                            | Types an out-of-range date, or an unreadable date or time, and submits. The form sends the old value.                                                           | #251, #261, #265    | Kit, documented                                                 |
| Calendar popup                                  | Presses Next until the last month. The button turns off and focus goes to the page.                                                                             | #252, #332          | Kit                                                             |
| MultiSelector, Tokenizer, Typeahead             | Types over the text in the field. The first letter can be lost, so "Lon" becomes "on". In MultiSelector and Tokenizer, only if the app does not store the text. | #258, #334          | Kit. Fixed in Effect-TS/effect#12307, which 4.2.2 does not have |
| Selector, MultiSelector with search             | Types a space first in the empty search. The highlighted row is picked or removed.                                                                              | #262                | Kit, documented                                                 |
| Tokenizer, Typeahead                            | Presses a key in a read-only field. The list opens, though nothing can be picked.                                                                               | #266                | Kit, documented                                                 |
| Tokenizer, Typeahead                            | Presses Escape in a dialog with the list closed. The picks are erased and the dialog stays open.                                                                | #271                | Kit, documented                                                 |
| Selector, MultiSelector, Typeahead or DateInput | Presses outside an open list or calendar in a dialog. Both the popup and the dialog close.                                                                      | #273, #333, PR #302 | Kit. In a selector, with search; `modal: true` closes the list  |
| NumberInput                                     | Types 90 where the limit is 50 and presses Enter. The field shows 90, and 50 is stored and sent.                                                                | #282                | Kit, documented                                                 |
| DropdownMenu submenu with a filter field        | Presses Escape in the field. The whole menu closes, not only the submenu.                                                                                       | #418                | Kit                                                             |
| DropdownMenu with a filter field                | Types a text that only a submenu's row in a group matches. The group does not show, though the arrow keys reach the row.                                        | #420                | Kit                                                             |
| Tokenizer, Typeahead with `search`              | Moves to a row, and an answer comes without it. Nothing is highlighted, and Enter submits the form.                                                             | #432                | Kit                                                             |

The other 22 issues are dropped. They are rare sequences, sub-second timing, a prop that the app changes during use, problems in the docs site's examples, or effects of the overnight code itself.

## Waiting on the kit

- `NavHeadingMenu`'s 300ms hover pause stays (`src/NavHeadingMenu.ts:260-323`). Without it, WebKit reopens the menu under a still pointer after Escape every time. Chromium does so every time if a click opened the menu, and only sometimes if hover did. The kit's `Menu` alone does it too, if its popup covers the trigger: always in WebKit, and in Chromium only if the popup also fades out. If the popup sits beside the trigger, neither browser reopens it.
- `NavHeadingMenu` and `menuRows.ts` still remove `href` from a disabled link. The kit cancels only its click (`packages/effect/src/ui/kit/Menu.ts:3585-3589`), and in Chromium a middle click opens the page.
- `DateInput` shows the month it will open on while its calendar is closed (`src/DateInput.ts:183-188`). The kit's `DatePicker` alone loses focus to the page if `open` and `month` change together.
