# Effect UI for port authors

A port puts Astryx's look on a headless component from Effect UI's kit. The kit owns behavior. This page is the reference that every port is written and judged against.

Citations are paths from the root of the Effect checkout at commit `41ae3ce37fa43400c9ec758dfaaaa07ee7708e82` (Effect 4.2.2). To find the checkout, run `vp dlx --config.minimum-release-age-exclude=@mw10013/rigging -s --package @mw10013/rigging@latest rigging refs path effect`. It prints `packages/effect`, two folders below the root.

## Patterns

### Who owns what

- Each value has one owner. If the caller sets the value or can refuse a change, it is a prop. If nobody outside decides it, it is in the component's Model. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:11-16`
- Do not copy a controlled prop into a Model. The two copies drift apart. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:41-44`
- Kit components are controlled. The Model above them holds `open` and `value`, and the kit only asks for changes. `ai-docs/src/90_ui/11_kit/10_dialog-form.ts:30-32`
- A port may be that Model for a value that nobody outside decides, such as `open` or the shown month. It then grants every request. `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:13-14`
- A close event is a request. The app can refuse it by not changing `open`, and can decide by its `reason`. `ai-docs/src/90_ui/11_kit/10_dialog-form.ts:39-45`
- A text field keeps the draft while the user types, and the app keeps the value. `TimeField` sends `Committed` on blur or Enter. `packages/effect/src/ui/kit/TimeField.ts:2-5`, `packages/effect/src/ui/kit/TimeField.ts:61-65`
- `NumberField` sends `Updated` while the user types and `Committed` when they finish. An app that refuses a change does not store it. The typed text stays until blur, and then the field shows the stored value. `packages/effect/src/ui/kit/NumberField.ts:116-126`
- A parent can only pass props to a child. Do not pass a counter prop that means "do it again". `ai-docs/src/90_ui/05_state/10_who-owns-the-state.ts:95-100`

### View function or component

- A kit module that keeps no state is a view function. It takes no `key`, and its event is an option that returns the caller's message. Wrap it in a plain function. `ai-docs/src/90_ui/11_kit/20_styled-wrappers.ts:14-16`
- A kit module that keeps state is a headless component. Two calls under one parent each need a stable `key`, so a wrapper function takes one. `ai-docs/src/90_ui/11_kit/20_styled-wrappers.ts:35-37`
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
- With `focusWithin`, the control's own label part names it. Do not draw `field.label`. `packages/effect/src/ui/kit/Field.ts:102-105`
- If you draw a description, pass `described`. Draw `error` in every field that can be invalid. `packages/effect/src/ui/kit/Field.ts:80-85`
- A disabled field disables its control, but the control's other parts do not know. Pass `disabled: field.disabled` to them. `packages/effect/src/ui/kit/Field.ts:87-89`

### Styling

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

## Symptoms from the overnight run

These come from the 52 issues of the overnight run and its undone pull requests. "Port" means that the port's own code causes it. "Kit" means that it shows in the kit alone, and "documented" means that the kit's JSDoc describes it. "Not run" means that the line comes from the issue and was not reproduced for this page.

| Component                                      | What a user does and sees                                                                                                   | Issue                  | Origin                                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------- |
| MultiSelector with search                      | Presses Enter on the empty, closed selector. The list does not stay open.                                                   | #224                   | Kit                                                                                   |
| MultiSelector, date and time inputs, FileInput | Presses the clear button, or empties a TimeInput and presses Tab. Focus goes to the page.                                   | #225, #232, #269, #290 | Port. FileInput not run                                                               |
| Drawer, AppShell                               | Drags the mouse over text to select it. The drawer swipes closed.                                                           | #228, #245             | Port. Not run                                                                         |
| Tokenizer, MultiSelector                       | Creates an entry whose text is an existing item's value. The two collide, and removing the token makes a Tokenizer vanish.  | #229, #246             | Port. Only the offer to create the duplicate in Tokenizer was run                     |
| Tooltip                                        | Presses Escape once with a tooltip open in a dialog. Both close.                                                            | #230                   | Port                                                                                  |
| DateRangeInput                                 | Presses the start day twice. A range shorter than `minRangeSpan` is accepted.                                               | #231                   | Port. Not run                                                                         |
| DateTimeInput                                  | Types a time and presses an arrow key. The field still shows the typed time, and leaving the field stores it over the step. | #234                   | Port                                                                                  |
| DateInput                                      | Types a date that the calendar shows as unavailable. The field accepts it.                                                  | #235                   | Kit, documented. Not run                                                              |
| MultiSelector, Tokenizer, Typeahead            | Types text and presses Enter with no row highlighted. The list closes and the form around it submits.                       | #243, #249, #256       | Kit, documented                                                                       |
| Date and time inputs                           | Types a date or time that is out of range or unreadable, and submits. The form sends the old value.                         | #251, #261, #265       | Kit for dates and unreadable text. Port for a time's range, now only in DateTimeInput |
| Calendar popup, Lightbox, Pagination           | Presses Next until the last month, image or page. The button turns off and focus goes to the page.                          | #252, #289             | Kit for the calendar. Port for Lightbox and Pagination, not run                       |
| MultiSelector, Tokenizer, Typeahead            | Types over the text in the field. The first letter can be lost, so "Lon" becomes "on".                                      | #258                   | Kit. Fixed in Effect-TS/effect#12307, which 4.2.2 does not have                       |
| MultiSelector with search                      | Types a space first in the empty search. The highlighted row is picked or removed.                                          | #262                   | Kit, documented                                                                       |
| Tokenizer, Typeahead                           | Presses a key in a read-only field. The list opens, though nothing can be picked.                                           | #266                   | Kit, documented                                                                       |
| Typeahead with a form name                     | Picks an item. Focus goes to the page.                                                                                      | #267                   | Port                                                                                  |
| DateInput, DateTimeInput, DateRangeInput       | Presses the clear button of a read-only field. The value is cleared.                                                        | #268                   | Port. Only DateInput was run                                                          |
| Typeahead                                      | Presses Escape in a dialog with the list closed. The picked value is erased and the dialog stays open.                      | #271                   | Kit, documented                                                                       |
| MultiSelector, Typeahead, DateInput            | Presses outside an open list or calendar in a dialog. Both the popup and the dialog close.                                  | #273, PR #302          | Kit. The port also passes `modal: false` in MultiSelector                             |
| NumberInput                                    | Types 90 where the limit is 50 and presses Enter. The field shows 90, and 50 is stored and sent.                            | #282                   | Kit, documented                                                                       |
| DateTimeInput                                  | Types a time with no day. The time shows, but the form sends no value.                                                      | #298                   | Port                                                                                  |

The other 22 issues are dropped. They are rare sequences, sub-second timing, a prop that the app changes during use, problems in the docs site's examples, or effects of the overnight code itself.

## Audit

This is a work list. The change that fixes a component deletes its table here, until only Patterns is left. Port files are in `src/` at `d213c1d8`. In the citations, `kit/` is `packages/effect/src/ui/kit/`, `kit-test/` is `packages/effect/test/ui/kit/`, and `guide/` is `ai-docs/src/90_ui/`.

"Delete" means that the kit or the browser already does it, or that it changes the kit's behavior or is the app's rule. "Thin" means that the need is real and a kit prop, part or event meets it with less code.

The four audits found these rows, before the rulings that shaped this list. `InfoTip` is in two of them.

| Audit             | Delete | Thin | Keep | Rows |
| ----------------- | ------ | ---- | ---- | ---- |
| Fields            | 28     | 17   | 22   | 67   |
| Pickers and menus | 33     | 9    | 11   | 53   |
| Overlays and nav  | 8      | 13   | 17   | 38   |
| Controls          | 7      | 18   | 30   | 55   |
| Total             | 76     | 57   | 80   | 213  |

**Order of work:** Calendar, DateInput, DateTimeInput, DateRangeInput, Tooltip, Drawer, Toast, Typeahead, Tokenizer, MultiSelector, Switch and ToggleButton, CheckboxInput and the disabled look in a `Fieldset`, the click-forwarding cards, NumberInput and the text fields, FileInput, the menus, Dialog, the rest.

Three changes reach outside their own component:

- `DateRangeInput` draws `Calendar`'s `HeldRangeCalendar`, so its span row goes in the same change as Calendar's.
- `CheckboxList` passes a field member to `CheckboxInput`. Split the box out of `CheckboxInput` first, or a second `Field` writes over it.
- `Table` and `FileInput` import `clickableContainer.ts`. The cards' change moves `belongsToControl` and `hasTextSelection` into `Table.ts`, and `FileInput`'s change deletes the file.

**The audits found nothing to change in:** Selector, Button, IconButton, ToggleButtonGroup, SegmentedControl, Collapsible, TabList, Toolbar, Pagination, List, ListItem, Link, Avatar, Banner, EmptyState, Spinner, ProgressBar, Kbd, CodeBlock, ScrollableArea, FormLayout, MoreMenu, SideNav, SideNavSection, SideNavHeading, TopNav, TopNavItem, Breadcrumbs, BreadcrumbItem, ChartAxis, ChartGrid, ChartLegend and ChartSwatch.

**Waiting on the kit:**

- `NavHeadingMenu`'s 300ms hover pause stays (`NavHeadingMenu.ts:274-317`). Without it, WebKit reopens the menu under a still pointer after Escape.
- `NavHeadingMenu` and `menuRows.ts` still remove `href` from a disabled link. The kit cancels only its click (`kit/Menu.ts:3585-3589`), and in Chromium a middle click opens the page.

### Calendar

| What the port does                                                                          | Where                                                  | Effect's way                                                                                                         | Verdict |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------- |
| Refuses days by range span, through a mount that copies the kit's anchor into its own Model | `Calendar.ts:435-438`, `548-558`, `607-682`            | The app's rule. It refuses a range by not storing `Picked`. `kit/RangeCalendar.ts:3-6`                               | delete  |
| Marks days outside the shown months unavailable                                             | `Calendar.ts:592-595`                                  | The kit lets a user pick them. `kit/Calendar.ts:87-91`                                                               | delete  |
| Marks days outside `min` and `max` unavailable                                              | `Calendar.ts:546-547`                                  | The kit disables them. `kit/Calendar.ts:274-275`                                                                     | delete  |
| Adds "selected", "range start" and so on to each day's label                                | `Calendar.ts:330-336`, `759-772`, `829`                | The kit writes the label, and `aria-selected` on the cell. `kit/Calendar.ts:460-464`, `kit/RangeCalendar.ts:259-262` | delete  |
| Works out selected, today, disabled and in-range days again                                 | `Calendar.ts:480-538`, `562-565`, `733-742`, `805-809` | Style from the day's data attributes. `kit/Calendar.ts:55-56`, `kit/RangeCalendar.ts:44-50`                          | thin    |
| Formats the day number                                                                      | `Calendar.ts:337`, `830`                               | `dayNumber(date)`. `kit/Calendar.ts:22-24`                                                                           | thin    |
| Writes `aria-multiselectable` on a range's grid                                             | `Calendar.ts:849-852`                                  | The kit writes it. `kit/RangeCalendar.ts:259`                                                                        | delete  |

### DateInput

| What the port does                                                                          | Where                         | Effect's way                                                      | Verdict |
| ------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------- | ------- |
| Draws the input with `field.control`, so moving to its own calendar marks the field touched | `DateInput.ts:492-493`, `529` | `field.focusWithin` and `field.member`. `kit/DatePicker.ts:55-61` | thin    |
| Writes `type="text"` and `autocomplete="off"`                                               | `DateInput.ts:533`, `535`     | The kit writes both. `kit/DateField.ts:338-344`                   | delete  |

### DateTimeInput

| What the port does                                                                      | Where                                                              | Effect's way                                                                            | Verdict |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------- |
| Joins the day and the time, and holds a time typed before a day without telling the app | `DateTimeInput.ts:187-195`, `229-240`, `278-303`, `376`            | `Picked` and `Committed` come apart, and the app joins them. `kit/TimeField.ts:192-202` | thin    |
| Clamps the time into its day's bounds, and drops a typed time outside them              | `DateTimeInput.ts:126-135`, `200-227`, `235`, `291`                | The app's rule, shown by its `Field`. `kit/TimeField.ts:42-43`                          | delete  |
| Drops a cleared time                                                                    | `DateTimeInput.ts:296`                                             | The kit commits null for empty text. `kit/TimeField.ts:61-63`                           | delete  |
| Steps the time on ArrowUp and ArrowDown                                                 | `DateTimeInput.ts:137-171`, `304-323`, `401-410`                   | The kit's one key is Enter. `kit/TimeField.ts:53-57`                                    | delete  |
| Tracks the time input's focus for a hint                                                | `DateTimeInput.ts:173-175`, `265`, `328-329`, `395-400`, `639-644` | Show the kit's `pattern` as the placeholder. `kit/TimeField.ts:18-19`                   | thin    |
| Draws two inputs as one `control`, and writes the time input's ARIA by hand             | `DateTimeInput.ts:581-586`, `608`, `646-652`                       | `group`, `member` and `legend`. `kit/Field.ts:39-43`, `kit/Field.ts:97-100`             | thin    |
| Writes `type="text"` and `autocomplete="off"`                                           | `DateTimeInput.ts:612`, `614`, `645`                               | The kit writes both. `kit/DateField.ts:338-344`, `kit/TimeField.ts:503-505`             | delete  |

### DateRangeInput

| What the port does                                                                          | Where                                         | Effect's way                                                                                      | Verdict |
| ------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------- |
| Refuses days by `minRangeSpan` and `maxRangeSpan`                                           | `DateRangeInput.ts:376-379`, `504-507`, `512` | As in Calendar. `kit/RangeCalendar.ts:3-6`                                                        | delete  |
| Checks each preset against the bounds, the spans and `dateConstraints`                      | `DateRangeInput.ts:657-703`                   | The app supplies the presets and can refuse a range. `guide/05_state/10_who-owns-the-state.ts:13` | delete  |
| Refuses to open while disabled                                                              | `DateRangeInput.ts:292-293`                   | The trigger takes `disabled`. `kit/Popover.ts:1235-1246`                                          | delete  |
| Writes `aria-invalid` over the field's                                                      | `DateRangeInput.ts:565`                       | `field.control` writes it. `kit/Field.ts:458-459`                                                 | delete  |
| Draws the button with `field.control`, so moving to its own popover marks the field touched | `DateRangeInput.ts:555-561`                   | `field.focusWithin` and `field.member`. `kit/Field.ts:44-48`                                      | thin    |

### Tooltip

| What the port does                                                                | Where                           | Effect's way                                                                                    | Verdict |
| --------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------- | ------- |
| Closes on Escape from its own document listener, so a dialog around it closes too | `Tooltip.ts:148-160`            | The kit closes only the tooltip. `kit/Tooltip.ts:97-100`, `kit-test/DialogDocument.test.ts:759` | delete  |
| Runs the caller's `view` twice to guess `describesTrigger`                        | `Tooltip.ts:206-297`, `310-312` | The caller passes the prop. It is false by default. `kit/Tooltip.ts:320-322`                    | delete  |
| Leaves the layer out of the view while closed                                     | `Tooltip.ts:323`                | The popover hides it. `kit/Tooltip.ts:791-792`                                                  | delete  |
| CSS padding for the gap                                                           | `Tooltip.ts:105-110`            | `sideOffset: 4`. `kit/Tooltip.ts:327`                                                           | thin    |

### Drawer

| What the port does                                                                    | Where                          | Effect's way                                                                    | Verdict |
| ------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------- | ------- |
| The content area is a plain `div`, so a mouse drag over text swipes the drawer closed | `Drawer.ts:270-275`            | The `content` part. `kit/Drawer.ts:22`, `kit/Drawer.ts:40-41`                   | thin    |
| `purpose: "form"` forces `disablePointerDismissal`                                    | `Drawer.ts:189-193`, `242`     | The caller passes the prop. `kit/Dialog.ts:363-364`                             | delete  |
| `hasScrim: false` forces `modal: false` and `disablePointerDismissal`                 | `Drawer.ts:184-188`, `241-243` | Read the scrim from `props.modal`. `kit/Dialog.ts:361-364`                      | thin    |
| `DrawerHeader` skips the `title` and `description` parts                              | `Drawer.ts:307-308`            | They name and describe the popup. `kit/Drawer.ts:25`, `kit/Dialog.ts:1414-1416` | thin    |

### Toast

| What the port does                                                  | Where                     | Effect's way                                                                                  | Verdict |
| ------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------- | ------- |
| `display: none` on the empty viewport, which hides the live regions | `Toast.ts:207-209`, `491` | They must be in the page before the first toast. `kit/Toast.ts:206`, `kit/Toast.ts:1120-1121` | delete  |

### Typeahead

| What the port does                                                                          | Where                                           | Effect's way                                                                                                             | Verdict |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------- |
| Reports the list closed under `minQueryLength`, so ArrowDown does nothing in an empty field | `Typeahead.ts:406-412`                          | The arrows open the list. `kit/Combobox.ts:123-125`                                                                      | delete  |
| Opens the list on focus (`hasEntriesOnFocus`)                                               | `Typeahead.ts:396-399`, `435`                   | It opens on a press, an arrow or typing. `kit/Combobox.ts:123-130`, `kit/Combobox.ts:487-488`                            | delete  |
| Closes the list from its own `focusout` handler                                             | `Typeahead.ts:401`, `436-438`                   | The kit asks to close. `kit/internal/combobox.ts:1475`                                                                   | delete  |
| Tracks `isEditing` to show the picked value as a token                                      | `Typeahead.ts:373`, `385-401`, `405`, `439-441` | Style from the field's `data-focused`. The token then stays hidden after a pick until focus leaves. `kit/Field.ts:65-66` | thin    |
| Turns `autoHighlight` on by default                                                         | `Typeahead.ts:696`                              | It is off by default. `kit/Combobox.ts:481-482`                                                                          | delete  |
| `maxMenuItems`, 10 by default                                                               | `Typeahead.ts:694`                              | `limit`. `kit/Combobox.ts:480`                                                                                           | thin    |
| Sets `autocomplete` and `autocorrect`                                                       | `Typeahead.ts:775`, `777`                       | The kit sets both. `kit/internal/combobox.ts:1681-1684`                                                                  | delete  |
| Writes `data-autofocus` beside `autofocus`                                                  | `Typeahead.ts:779`                              | Effect reads only `[autofocus]`. `kit/Dialog.ts:711`                                                                     | delete  |

### Tokenizer

| What the port does                                      | Where                                                  | Effect's way                                                                                                 | Verdict |
| ------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------- |
| Drops the `Picked` that Escape sends on a closed field  | `Tokenizer.ts:369-372`                                 | Escape clears the value, and the app may refuse it. `kit/Combobox.ts:129-130`                                | delete  |
| Reports the list closed under `minQueryLength`          | `Tokenizer.ts:413-418`                                 | As in Typeahead. `kit/Combobox.ts:123-125`                                                                   | delete  |
| Opens the list on focus (`hasEntriesOnFocus`)           | `Tokenizer.ts:394-397`, `446`                          | As in Typeahead. `kit/Combobox.ts:123-130`, `kit/Combobox.ts:487-488`                                        | delete  |
| Filters, limits and hides picked items itself           | `Tokenizer.ts:319-343`, `421`                          | `filter`, `locale` and `limit`. `kit/Combobox.ts:475-480`                                                    | thin    |
| Takes and emits values as `{ value, label }`            | `Tokenizer.ts:256-265`, `385-392`, `420-422`           | Values are strings, and `selectedItems` has the labels. `kit/Combobox.ts:470-471`, `kit/Combobox.ts:759-760` | delete  |
| Create row, as a fake item with its own `Created` event | `Tokenizer.ts:253`, `329-341`, `374-384`               | The app adds the item and reads it from `Picked`. `kit/Combobox.ts:158-162`                                  | delete  |
| `maxEntries` closes the list and hides the input        | `Tokenizer.ts:312-313`, `320`, `395`, `418`, `688-689` | The app's rule, shown by its `Field`. `kit/Combobox.ts:566-567`                                              | delete  |
| Drops repeated queries and renames the event `Queried`  | `Tokenizer.ts:365-368`                                 | Pass `RequestedInputValue` on. `kit/Combobox.ts:568-571`                                                     | thin    |
| Fixes `autoHighlight: true`                             | `Tokenizer.ts:424`                                     | It is off by default. `kit/Combobox.ts:481-482`                                                              | delete  |
| Writes `data-autofocus` beside `autofocus`              | `Tokenizer.ts:701`                                     | As in Typeahead. `kit/Dialog.ts:711`                                                                         | delete  |

### MultiSelector

| What the port does                                      | Where                                                     | Effect's way                                                                                                                                     | Verdict |
| ------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Lists the values selected at opening first              | `MultiSelector.ts:623`, `690-701`, `763`, `841`           | Items are drawn in the order given. `kit/Combobox.ts:469`, `kit/Select.ts:411-412`                                                               | delete  |
| Filters the options and drops empty sections itself     | `MultiSelector.ts:690-730`, `759-771`, `907-908`          | `filter`, `locale` and `groups`. Only the dividers need a walk. `kit/Combobox.ts:56-60`, `kit/Combobox.ts:475-479`                               | thin    |
| Select-all row, as a fake item and a rewritten `Picked` | `MultiSelector.ts:148`, `774-792`, `804-820`, `1246-1256` | A pick toggles one value, so a bulk pick is the app's. `kit/Combobox.ts:472-474`, `kit-test/Combobox.test.ts:657-690`                            | delete  |
| Create row, as a fake item with its own `Created` event | `MultiSelector.ts:150`, `747-757`, `847-861`, `912`       | As in Tokenizer. `kit/Combobox.ts:158-162`                                                                                                       | delete  |
| Clear button that emits an empty `Picked`               | `MultiSelector.ts:864-865`, `879-883`, `1511-1519`        | The `clear` part, which also moves focus. Only the `Select` branch needs a button. `kit/Combobox.ts:50-52`, `kit/internal/combobox.ts:1415-1423` | thin    |
| Draws the empty part only while the list is empty       | `MultiSelector.ts:1264-1278`                              | Always draw it, so that its live region stays. `kit/Combobox.ts:52-53`                                                                           | thin    |
| `modal: false` on the `Select` branch                   | `MultiSelector.ts:891`                                    | It is true by default. `kit/Select.ts:422-424`                                                                                                   | delete  |
| Sets `autocorrect` on the search input                  | `MultiSelector.ts:1452`                                   | The kit sets it. `kit/internal/combobox.ts:1681-1684`                                                                                            | delete  |

### Switch and ToggleButton

| What the port does                                                                                   | Where                                    | Effect's way                                                                                            | Verdict |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------- |
| `isLoading` drops the toggle without telling the app                                                 | `Switch.ts:396`, `ToggleButton.ts:190`   | The app ignores it in `update`. `kit/Button.ts:35-38`, `kit/Switch.ts:224-229`, `kit/Toggle.ts:113-116` | delete  |
| `Switch` takes the disabled look from `props.disabled`, so it looks enabled in a disabled `Fieldset` | `Switch.ts:376`, `406-407`, `442`, `538` | `field.disabled`. `kit/Switch.ts:31-33`                                                                 | thin    |

### CheckboxInput, CheckboxList and the disabled look

| What the port does                                                            | Where                                                          | Effect's way                                                                                 | Verdict |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------- |
| `CheckboxInput` writes its own ids, `for`, `aria-describedby` and alert       | `CheckboxInput.ts:333-340`, `364-370`, `438`, `484`, `502-503` | `checkbox.root(field.control(h.button))`. `kit/Checkbox.ts:41-45`                            | thin    |
| `CheckboxInput` shows its error while disabled                                | `CheckboxInput.ts:259-261`, `371-373`, `489-503`               | `invalid`, and `Field` hides it while disabled. `kit/Field.ts:50-53`, `kit/Field.ts:195-200` | delete  |
| `CheckboxInput` writes `aria-invalid="false"` when required                   | `CheckboxInput.ts:374-376`                                     | The kit writes `"true"` or nothing. `kit/Field.ts:459`                                       | delete  |
| `CheckboxList`'s parent row works out whether all are ticked                  | `CheckboxList.ts:267-273`                                      | The checkbox part returns `checked`. `kit/Checkbox.ts:322-324`                               | thin    |
| `CheckboxList` draws two labels a row and joins the description ids           | `CheckboxList.ts:278-283`, `320-365`                           | One label, and `field.member` adds the ids. `kit/Checkbox.ts:39-41`, `kit/Field.ts:335-337`  | thin    |
| Slider, RadioList and CheckboxList take the disabled look from their own prop | `field.ts:690`, `723`, `743`                                   | `field.disabled` includes a `Fieldset`. `kit/Field.ts:87-93`, `kit/Fieldset.ts:49-53`        | thin    |

### Click-forwarding cards

These are `SelectableCard`, `ClickableCard` and `clickableContainer.ts`.

| What the port does                                    | Where                                                                                                             | Effect's way                                                                                                                                                                                     | Verdict |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Finds the card's control and clicks it from code      | `clickableContainer.ts:29-72`, `84-92`, `106-121`, `SelectableCard.ts:307-314`, `ClickableCard.ts:210-228`, `249` | A `<label>` around a button. For a link, the browser's own click on an `<a>` stretched over the card, though its text can then not be selected. `kit/Checkbox.ts:39-41`, `kit/Checkbox.ts:63-64` | thin    |
| Opens new tabs with `window.open`                     | `clickableContainer.ts:94-104`, `110-118`, `123-128`                                                              | None. The browser does it for a real link.                                                                                                                                                       | delete  |
| Ignores a click that ends a text selection            | `clickableContainer.ts:74-82`, `92`                                                                               | None. The browser does it for a `<label>`.                                                                                                                                                       | delete  |
| Turns off the card's press paint with an inline style | `clickableContainer.ts:55`, `130-150`                                                                             | A CSS `:has()` rule, since state is styled in CSS. `guide/11_kit/20_styled-wrappers.ts:90-91`                                                                                                    | thin    |

### NumberInput and the text fields

| What the port does                                                                  | Where                                                       | Effect's way                                                                                     | Verdict |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------- |
| `NumberInput` writes `aria-required`                                                | `NumberInput.ts:452`                                        | The kit writes `required`. `kit/NumberField.ts:1648`                                             | delete  |
| `NumberInput`, `TextInput` and `TextArea` write `data-autofocus` beside `autofocus` | `NumberInput.ts:451`, `TextInput.ts:284`, `TextArea.ts:332` | As in Typeahead. `kit/Dialog.ts:711`                                                             | delete  |
| `TextInput` and `TextArea` remove `name` while disabled                             | `TextInput.ts:273`, `TextArea.ts:319`                       | A disabled control submits nothing. `kit/Input.ts:34-35`, `kit/Field.ts:345-349`                 | delete  |
| `TextArea` copies the inside of the kit's `Input`                                   | `TextArea.ts:254-274`, `300`, `336-338`                     | `field.control` takes a `<textarea>` and disables it. `kit/Field.ts:345-347`, `kit/Field.ts:451` | thin    |
| `field.ts` shows the error of a disabled field                                      | `field.ts:748`, `759-766`                                   | The kit hides it. `kit/Field.ts:50-51`, `kit/Field.ts:195-196`                                   | delete  |
| `InputGroup` writes `aria-disabled` on the group                                    | `InputGroup.ts:201`                                         | The kit marks the group and disables each member. `kit/Field.ts:59-61`, `kit/Field.ts:345-346`   | delete  |

### FileInput

| What the port does                                        | Where                     | Effect's way                                                                                           | Verdict |
| --------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ | ------- |
| Hides the trigger and clicks it from listeners on the box | `FileInput.ts:444`, `456` | Stack `root` and `trigger` on one `<button>`, with the clear button beside it. `kit/FileDrop.ts:14-16` | thin    |

### NavHeadingMenu

| What the port does                      | Where                                                         | Effect's way                                                 | Verdict |
| --------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------ | ------- |
| `modal: false`                          | `NavHeadingMenu.ts:389`                                       | A menu opened by hover is never modal. `kit/Menu.ts:512-515` | delete  |
| `closeDelay: 200`                       | `NavHeadingMenu.ts:392`                                       | It is 0 by default. `kit/Menu.ts:527-528`                    | delete  |
| Links close the menu in `TopNavHeading` | `NavHeadingMenu.ts:360`, `461`, `490`, `TopNavHeading.ts:299` | A link leaves it open by default. `kit/Menu.ts:46-47`        | delete  |

### TopNavMenu

| What the port does                         | Where                      | Effect's way                                                                  | Verdict |
| ------------------------------------------ | -------------------------- | ----------------------------------------------------------------------------- | ------- |
| `delay` 150 and `hideDelay` 200 by default | `TopNavMenu.ts:301-302`    | `delay` and `closeDelay`, with the kit's defaults. `kit/Menu.ts:527-528`      | thin    |
| `modal: false`                             | `TopNavMenu.ts:299`        | As in NavHeadingMenu. `kit/Menu.ts:512-515`                                   | delete  |
| Links close the menu by default            | `TopNavMenu.ts:360`, `372` | As in NavHeadingMenu. `kit/Menu.ts:46-47`                                     | delete  |
| `aria-label` on the popup                  | `TopNavMenu.ts:352`        | `aria-labelledby` names it from the trigger and wins. `kit/Menu.ts:2605-2608` | delete  |

### TabMenu

| What the port does                       | Where                | Effect's way                                       | Verdict |
| ---------------------------------------- | -------------------- | -------------------------------------------------- | ------- |
| Radio rows close the menu                | `TabMenu.ts:458`     | They leave it open by default. `kit/Menu.ts:46-47` | delete  |
| `aria-label` on the popup                | `TabMenu.ts:441`     | As in TopNavMenu. `kit/Menu.ts:2605-2608`          | delete  |
| Draws the heading as a presentation span | `TabMenu.ts:443-445` | `group` and `groupLabel`. `kit/Menu.ts:2618-2621`  | thin    |

### DropdownMenu and ContextMenu

| What the port does                                    | Where                                                                   | Effect's way                                                                                                           | Verdict |
| ----------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------- |
| Link rows close the menu by default                   | `menuRows.ts:504`, `519`                                                | As in NavHeadingMenu. `kit/Menu.ts:46-47`                                                                              | delete  |
| Cancels a touch drag on a menu with nothing to scroll | `holdFittingMenu.ts:17-41`, `DropdownMenu.ts:292`, `ContextMenu.ts:217` | The kit leaves the page scrollable under a narrow popup. Check pull-to-refresh on iOS. `kit/internal/modal.ts:434-439` | delete  |

### Dialog

| What the port does                                                         | Where                          | Effect's way                                        | Verdict |
| -------------------------------------------------------------------------- | ------------------------------ | --------------------------------------------------- | ------- |
| `purpose: "form"` forces `disablePointerDismissal` over the caller's props | `Dialog.ts:260-266`, `430-433` | The caller passes the prop. `kit/Dialog.ts:363-364` | delete  |

### Popover

| What the port does                                               | Where                           | Effect's way                                                                       | Verdict |
| ---------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------- | ------- |
| `content` never gets the parts, and `label` becomes `aria-label` | `Popover.ts:157-167`, `238-239` | Pass it `title`, `description`, `close` and `initialFocus`. `kit/Popover.ts:23-27` | thin    |
| CSS padding for the gap                                          | `Popover.ts:104-109`, `213`     | `sideOffset: 4`. `kit/Popover.ts:54-57`                                            | thin    |

### HoverCard

| What the port does      | Where                         | Effect's way                              | Verdict |
| ----------------------- | ----------------------------- | ----------------------------------------- | ------- |
| CSS padding for the gap | `HoverCard.ts:128-133`, `216` | `sideOffset: 4`. `kit/PreviewCard.ts:294` | thin    |

### Lightbox

| What the port does                                    | Where                            | Effect's way                                | Verdict |
| ----------------------------------------------------- | -------------------------------- | ------------------------------------------- | ------- |
| A plain Close button that calls the caller's `onEmit` | `Lightbox.ts:361-372`, `458-460` | The `close` part. `kit/Dialog.ts:1727-1735` | delete  |

### AppShell

| What the port does                                                      | Where                                       | Effect's way                                                                | Verdict |
| ----------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------- | ------- |
| Reads clicks in the drawer by tag and class name, to close it on a pick | `AppShell.ts:467-500`, `544-550`, `748-751` | The app knows when it navigates, so it decides `open`. `kit/Drawer.ts:7-10` | thin    |
| Focuses main from a click listener on the skip link                     | `AppShell.ts:107-121`, `780`                | None. Chromium does it. Check in Firefox and Safari first.                  | delete  |
| The drawer skips the `content` part                                     | `AppShell.ts:748-752`                       | As in Drawer. `kit/Drawer.ts:22`, `kit/Drawer.ts:40-41`                     | thin    |

### SideNavItem

| What the port does                              | Where                                      | Effect's way                                                                                                                  | Verdict |
| ----------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ------- |
| Stops a disabled row's clicks with a mount      | `SideNavItem.ts:382-396`, `652`            | `Button` with `disabled` and `focusableWhenDisabled`. `kit/Button.ts:26-28`                                                   | thin    |
| Closes the rail's flyout on any click inside it | `SideNavItem.ts:398-407`, `449-455`, `803` | `closeOnClick` on each `NavigationMenu` link. Probe first, since the rows are separate views. `kit/NavigationMenu.ts:644-647` | thin    |
| CSS padding for the flyout's gap                | `SideNavItem.ts:280`                       | `sideOffset: 4`. `kit/Popover.ts:54-57`                                                                                       | thin    |

### Slider

| What the port does                           | Where                         | Effect's way                                                                 | Verdict |
| -------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------- | ------- |
| A range names its root with its own label id | `Slider.ts:468`, `478`, `577` | `slider.root(field.group(h.div))` with `field.legend`. `kit/Slider.ts:48-54` | thin    |

### Token

| What the port does                      | Where              | Effect's way                                    | Verdict |
| --------------------------------------- | ------------------ | ----------------------------------------------- | ------- |
| Keeps disabled buttons in the tab order | `Token.ts:338-340` | They leave it by default. `kit/Button.ts:22-24` | delete  |

### Table

| What the port does                                  | Where           | Effect's way                          | Verdict |
| --------------------------------------------------- | --------------- | ------------------------------------- | ------- |
| Sets `aria-haspopup="dialog"` on the filter trigger | `Table.ts:1178` | The kit sets it. `kit/Popover.ts:839` | delete  |

### Chart and ChartTooltip

| What the port does                                        | Where                     | Effect's way                                                                 | Verdict |
| --------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------- | ------- |
| Works out the next point for the arrow keys, Home and End | `Chart.ts:275-298`        | `ListNavigation.target` with `loop: "none"`. `kit/ListNavigation.ts:204-221` | thin    |
| Wraps `trackPosition` in a mount of its own               | `ChartTooltip.ts:342-347` | `TrackPosition`. `kit/Positioning.ts:1898-1900`                              | thin    |
| Copies `positionerStyle`                                  | `ChartTooltip.ts:452-460` | The kit exports it. `kit/Positioning.ts:1272-1273`                           | thin    |
