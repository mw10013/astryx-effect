# TimeInput

A labelled text field for a time of day. The user types a time and commits it with Enter or by leaving the field, or steps it with ArrowUp and ArrowDown. It is one text input: it has no hour, minute or AM/PM segments and no picker popup.

## Sub-features

- `ti-commit`: Enter or blur commits a typed time, in 12-hour or 24-hour spelling, and the field shows it reformatted.
- `ti-step`: ArrowUp and ArrowDown move the typed time, or else the value, by `increment` minutes, and stop at `min` and `max`.
- `ti-reject`: a time out of range, or text that isn't a time, stays in the field on Enter or blur, invalid, until the next edit.
- `ti-form`: in a form, Enter submits a valid typed time at once. Enter on refused text, or with a modifier key on typed text, submits nothing. Refused text submits no form that uses the browser's checks, or posts its own text from a submit button in a `novalidate` one. No example on the site has a form, so `test/time-input-form.test.ts` proves it.
- `ti-clear`: the clear button empties the field and moves focus to it, whatever text it held. An emptied field's clear button is no Tab stop, and a read-only field has none. The empty field with focus shows a format hint and steps from `now`.
- `ti-24h`: a 24-hour field with seconds formats, steps and wraps at midnight.

## How to get to it (user POV)

- `${URL}components/time-input`. Sources are in `site/showcase/time-input/examples/`.
  - "Controlled, in office hours" (`TimeInputMeeting.ts`): `textbox "Starts at"`, first `9:30 AM`, with the text `Stored as 09:30` under it. 8 AM to 6 PM, 15-minute steps, `now` 12:00.
  - "Sizes, 24-hour, seconds, status, loading and disabled" (`TimeInputStates.ts`): `textbox "Launch"`, first `21:15:30`, with 1-minute steps. `Saving` (loading, and still editable) and `Locked` (disabled) show `10:00 AM`.
- Format: `LOCALE` in `src/locale.ts` is `en`, so times show as `9:30 AM`, with no leading zero and a plain space before AM or PM. The stored value is always 24-hour `HH:mm`.
- Browser test: `test/time-input.test.ts`, page `test/time-input-client/index.html`. It writes `time=<HH:mm|none>` to an `<output>`. `test/time-input-form.test.ts`, page `test/time-input-form-client/index.html` (`?field=time|date-time`, `&place=form|novalidate|dialog|group`), covers both time fields in a form, a dialog and an `InputGroup`. It writes `value=<HH:mm|none> submits=[posts=<start> holds=<HH:mm>; …]`, without `posts` for `date-time`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/time-input"`. Each recipe reloads the page itself.

**Type a time.** Returns `["9:30 AM","2:30 PM","2:45 PM","9:15 AM"]`: the first value, then `2:30 pm` with Enter, `14:45` with Enter, and `9:15` with Tab.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const seen = [await field.inputValue()];
  for (const [text, key, stored] of [["2:30 pm", "Enter", "14:30"], ["14:45", "Enter", "14:45"], ["9:15", "Tab", "09:15"]]) {
    await field.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(text);
    await page.keyboard.press(key);
    await page.getByText(`Stored as ${stored}`, { exact: true }).waitFor();
    seen.push(await field.inputValue());
  }
  return seen;
}'
```

**Step with the arrows.** Returns `["9:45 AM","9:30 AM","9:15 AM","5:50 PM","5:35 PM"]`. The last value proves that ArrowUp at 5:50 PM was refused, because ArrowDown then leaves from 5:50 PM.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const stored = (time) => page.getByText(`Stored as ${time}`, { exact: true }).waitFor();
  const seen = [];
  const press = async (key, time) => {
    await page.keyboard.press(key);
    await stored(time);
    seen.push(await field.inputValue());
  };
  await field.click();
  await press("ArrowUp", "09:45");
  await press("ArrowDown", "09:30");
  await press("ArrowDown", "09:15");
  await field.fill("5:50 pm");
  await press("Enter", "17:50");
  await page.keyboard.press("ArrowUp");
  await press("ArrowDown", "17:35");
  return seen;
}'
```

**Step over typed text.** Returns `["2:15 PM","2:15 PM","Stored as 14:15","4:00 pm","6:00 pm","Stored as 16:00"]`: the field after `2:00 pm` and ArrowUp, the field and the stored time after Tab, then `4:00 pm` typed key by key right after another step. The last two show that a refused step, up from a typed 6 PM, keeps the typed text and stores nothing.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const shown = page.getByText(/^Stored as /);
  const stored = (time) => page.getByText(`Stored as ${time}`, { exact: true }).waitFor();
  await field.fill("2:00 pm");
  await field.press("ArrowUp");
  await stored("14:15");
  const seen = [await field.inputValue()];
  await field.press("Tab");
  await page.waitForTimeout(200);
  seen.push(await field.inputValue(), await shown.textContent());
  await field.press("ArrowUp");
  await field.press("ControlOrMeta+a");
  await page.keyboard.type("4:00 pm");
  seen.push(await field.inputValue());
  await field.press("Enter");
  await stored("16:00");
  await field.fill("6:00 pm");
  await field.press("ArrowUp");
  await page.waitForTimeout(200);
  seen.push(await field.inputValue(), await shown.textContent());
  return seen;
}'
```

**Reject.** Returns `["7:00 pm","true","7:00 pm","7:00",null,"3pm","true","13:00 PM","true","9:30:15 AM","true",1]`. `7:00 pm` is past `max`: it stays after Enter with `aria-invalid` and the alert `Invalid time`, and after Tab. An edit removes the error. Each of the next three texts stays, invalid, after Enter and Tab. The 1 means the stored time never changed.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const seen = [];
  await field.fill("7:00 pm");
  await field.press("Enter");
  const error = page.getByRole("alert").getByText("Invalid time", { exact: true });
  await error.waitFor();
  seen.push(await field.inputValue(), await field.getAttribute("aria-invalid"));
  await field.press("Tab");
  await error.waitFor();
  seen.push(await field.inputValue());
  await field.fill("7:00");
  await error.waitFor({ state: "detached" });
  seen.push(await field.inputValue(), await field.getAttribute("aria-invalid"));
  for (const text of ["3pm", "13:00 PM", "9:30:15 AM"]) {
    await field.fill(text);
    await field.press("Enter");
    await field.press("Tab");
    await error.waitFor();
    seen.push(await field.inputValue(), await field.getAttribute("aria-invalid"));
  }
  seen.push(await page.getByText("Stored as 09:30", { exact: true }).count());
  return seen;
}'
```

**Clear, then step from empty.** Returns `["","true",0,"e.g., 2:30 PM","Select a time","12:15 PM",null]`: the empty value, `aria-invalid`, the count of clear buttons left, the placeholder with the focus Clear gave the field and after it leaves, then the value and `aria-invalid` after ArrowUp.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const clear = page.getByRole("button", { name: "Clear Starts at", exact: true });
  await clear.click();
  await page.getByText("Choose a start time", { exact: true }).waitFor();
  const seen = [await field.inputValue(), await field.getAttribute("aria-invalid"), await clear.count(), await field.getAttribute("placeholder")];
  await field.press("Tab");
  seen.push(await field.getAttribute("placeholder"));
  await field.focus();
  await page.keyboard.press("ArrowUp");
  await page.getByText("Stored as 12:15", { exact: true }).waitFor();
  seen.push(await field.inputValue(), await field.getAttribute("aria-invalid"));
  return seen;
}'
```

**24-hour field, and the loading and disabled ones.** Returns `["21:15:30","21:16:30","07:05:00","00:00:59",false,true]`: the first value, ArrowUp, `7:05` with Enter, ArrowUp from 23:59:59, then whether Saving and Locked are disabled.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Launch", exact: true });
  const shows = (value) => page.waitForFunction((v) => document.activeElement?.value === v, value, { timeout: 3000 });
  const seen = [await field.inputValue()];
  await field.click();
  await page.keyboard.press("ArrowUp");
  await shows("21:16:30");
  seen.push(await field.inputValue());
  await field.fill("7:05");
  await page.keyboard.press("Enter");
  await shows("07:05:00");
  seen.push(await field.inputValue());
  await field.fill("23:59:59");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowUp");
  await shows("00:00:59");
  seen.push(await field.inputValue());
  for (const name of ["Saving", "Locked"]) seen.push(await page.getByRole("textbox", { name, exact: true }).isDisabled());
  return seen;
}'
```

- **Read the messages.** When the app changes `min`, `max` or a lock, the port's instance logs `ChangedLimitsTimeInput`, and `DrewPropsTimeInput` if that starts or ends an error. A changed error is the event `ChangedEntryError` on the message that caused it. `list_entries` with `"filter":"messages"` and `"limit":100` shows, on the instance whose path ends `TimeInputMeeting[]/AstryxTimeInput[]/TimeField[]`, one `UpdatedInput` per typed character (after an `EditedText` on `AstryxTimeEdits[]`, an `EditedTimeEntry` on the port's instance, and before its `TypedTimeEntry`), then `PressedEnter` or `BlurredInput`. The port's instance (path ending `AstryxTimeInput[]`) shows `CommittedTimeEntry`, and `TimeInputMeeting[]` shows `CommittedTime`. An arrow logs `SteppedTimeEntry` on the port's instance, then `CommittedTime`. `FocusedTimeEntry` and `BlurredTimeEntry` log the focus.
- **Read the key.** `get_entry` on the `SteppedTimeEntry` of ArrowUp from 9:15 AM shows `"up": true`, the source `keydown`, the props `min`, `max` and `increment`, and the event `{"_tag": "Committed", "time": "09:30"}`. A refused step, and a `CommittedTimeEntry` out of range, show `"events": []`, and the second sets the entry's `text` to `Refused`. An Enter that must not submit a form also logs `HeldEnterTimeEntry`. `PressedEnter` on text that isn't a time shows the Model `{"draft": "3pm"}` and `"events": []`, and `HeldEnterTimeEntry`, or `BlurredTimeEntry`, sets `Refused` with a null `time`. The clear button logs `PressedClearTimeInput`, `ClickedClearTimeInput`, `DateInput.SettleText`, whose blur commits or drops the typed text, and then `ClearedTimeInput`.
- **End state.** After ArrowUp from 9:15 AM, `get_state` returns `{"time": "09:30"}` on `TimeInputMeeting[]`, `{"entry": {"isFocused": true, "text": {"_tag": "Dropped", "inKit": "9:15 AM"}}, "reportedError": null}` on `AstryxTimeInput[]` and `{"draft": null}` on `TimeField[]`.
- **Proof.** `$B screenshot --filename .verify/$RUN/time-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/time-input.test.ts test/time-input-form.test.ts test/text-entry.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only TimeInput`: 28 cases, and none differ.

## Gotchas

- While `readOnly` or `disabled`, the field hides refused text and shows its value. The text and its error come back after, unless the value changed. `test/text-entry.test.ts` crosses what the box holds with what the app changes, and proves it.
- When the app's `min` and `max` come to allow refused text, the text stays without its error, as `uncommitted` in `onEntryErrorChange`. Enter in the box, or leaving it, then commits it. Until then the browser's checks hold the form. The app's change never commits it.
- After a step over typed text, the kit's `TimeField[]` still holds the text as its `draft` until Enter or blur. The port's entry is then `Dropped` with the same text: it hides the text and ignores its commit until the next edit or blur, so read the field, not the kit's Model.
- `Invalid time`, for a time out of range, is the field's own error. `Choose a start time` shows only while the value is empty, which is the example's own rule. Text that isn't a time shows it too.
- The kit doesn't export its parser, so `readTime` in `src/TimeInput.ts` decides whether Enter may submit. Text that only the kit reads commits on the first Enter and submits on the second.
- `3pm` isn't a time here: the kit's parser needs minutes. Seconds are refused unless the field has `seconds`.
- ArrowLeft and ArrowRight only move the text cursor. An arrow with Control, Alt or Meta held doesn't step (`stepKey` in `src/TimeInput.ts`).
- Typing and formatting come from the kit's `TimeField` (`node_modules/effect/src/ui/kit/TimeField.ts`, whose JSDoc documents them). Stepping, `min`, `max`, the hint and the clear button are the port's, in `src/TimeInput.ts`. Don't edit `node_modules`.
