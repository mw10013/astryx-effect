# TimeInput

A labelled text field for a time of day. The user types a time and commits it with Enter or by leaving the field. It is one text input: it has no hour, minute or AM/PM segments, no arrow stepping and no picker popup. The behavior is the kit's `TimeField`; the port adds the look and a clear button.

## Sub-features

- `ti-commit`: Enter or blur commits a typed time, in 12-hour or 24-hour spelling, and the field shows it reformatted.
- `ti-hours`: the field commits any valid time. The example's own check marks one outside opening hours invalid and shows its error.
- `ti-unreadable`: text that isn't a time stays on Enter and reverts on blur.
- `ti-clear`: the clear button empties the field and moves focus to it. The empty field shows the kit's format while it has focus.
- `ti-24h`: a 24-hour field with seconds.

## How to get to it (user POV)

- `${URL}components/time-input`. Sources are in `site/showcase/time-input/examples/`.
  - "Controlled, with opening hours" (`TimeInputMeeting.ts`): `textbox "Starts at"`, first `9:30 AM`, with the text `Stored as 09:30` under it. The app's hours are 8 AM to 6 PM.
  - "Sizes, 24-hour, seconds, status, loading and disabled" (`TimeInputStates.ts`): `textbox "Launch"`, first `21:15:30`. `Saving` (loading) and `Locked` are both disabled and show `10:00 AM`.
- Format: `LOCALE` in `src/locale.ts` is `en`, so times show as `9:30 AM`, with no leading zero and a plain space before AM or PM. The stored value is always 24-hour `HH:mm`.
- Browser test: `test/time-input.test.ts`, page `test/time-input-client/index.html`. It writes `time=<HH:mm|none>` to an `<output>`.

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

**Unreadable text.** Returns `["3pm","9:30 AM","13:00 PM","9:30 AM","9:30:15 AM","9:30 AM",1]`. Each text stays after Enter and reverts after Tab. The 1 means the stored time never changed.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const input = await field.elementHandle();
  const seen = [];
  for (const text of ["3pm", "13:00 PM", "9:30:15 AM"]) {
    await field.fill(text);
    await field.press("Enter");
    await page.waitForTimeout(200);
    seen.push(await field.inputValue());
    await field.press("Tab");
    await page.waitForFunction((i) => i.value === "9:30 AM", input, { timeout: 3000 });
    seen.push(await field.inputValue());
  }
  seen.push(await page.getByText("Stored as 09:30", { exact: true }).count());
  return seen;
}'
```

**Outside opening hours.** Returns `["7:00 PM","true","Choose a time from 8 AM to 6 PM",null,0]`: the committed value, `aria-invalid` and the error, then `aria-invalid` and the count of errors after `10:00` corrects it.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const error = page.getByRole("alert").filter({ hasText: "Choose a time" });
  await field.fill("7:00 pm");
  await field.press("Enter");
  await page.getByText("Stored as 19:00", { exact: true }).waitFor();
  const seen = [await field.inputValue(), await field.getAttribute("aria-invalid"), await error.textContent()];
  await field.fill("10:00");
  await field.press("Enter");
  await page.getByText("Stored as 10:00", { exact: true }).waitFor();
  seen.push(await field.getAttribute("aria-invalid"), await error.count());
  return seen;
}'
```

**Clear.** Returns `["","true",0,"hh:mm am","Select a time"]`: the empty value, `aria-invalid`, the count of clear buttons left, then the placeholder with focus, where the press leaves it, and after Tab.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Starts at", exact: true });
  const clear = page.getByRole("button", { name: "Clear Starts at", exact: true });
  await clear.click();
  await page.getByText("Choose a start time", { exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.placeholder === "hh:mm am");
  const seen = [await field.inputValue(), await field.getAttribute("aria-invalid"), await clear.count(), await field.getAttribute("placeholder")];
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => document.activeElement?.placeholder !== "hh:mm am");
  seen.push(await field.getAttribute("placeholder"));
  return seen;
}'
```

**24-hour field, and the disabled ones.** Returns `["21:15:30","07:05:00",true,true]`: the first value, `7:05` with Enter, then whether Saving and Locked are disabled.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Launch", exact: true });
  const seen = [await field.inputValue()];
  await field.fill("7:05");
  await field.press("Enter");
  await page.waitForFunction(() => document.activeElement?.value === "07:05:00", null, { timeout: 3000 });
  seen.push(await field.inputValue());
  for (const name of ["Saving", "Locked"]) seen.push(await page.getByRole("textbox", { name, exact: true }).isDisabled());
  return seen;
}'
```

- **Read the messages.** `list_entries` with `"filter":"messages"` and `"limit":100` shows, on the instance whose path ends `TimeInputMeeting[]/AstryxTimeInput[]/TimeField[]`, one `UpdatedInput` per typed character, then `PressedEnter` or `BlurredInput`. `TimeInputMeeting[]` then shows `CommittedTime`. A press on the clear button logs `PressedClear` on the port's own `AstryxTimeInput[]`, then `CommittedTime`, and the focus move as `HtmlCommand.focus`.
- **Proof.** `$B screenshot --filename .verify/$RUN/time-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/time-input.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only TimeInput`: 27 cases, and none differ.

## Gotchas

- The clear button is out of the tab order, so the keyboard clears by emptying the text.
- `3pm` isn't a time here: the kit's parser needs minutes. Seconds are refused unless the field has `seconds`.
- Typing, committing and formatting come from the kit's `TimeField` (`node_modules/effect/src/ui/kit/TimeField.ts`, whose JSDoc documents them). Don't edit `node_modules`.
