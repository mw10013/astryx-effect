# Dialog

A modal overlay opened from a button. Focus moves into it, Tab stays inside, and focus returns to the button on close. `AlertDialog` is the same dialog with role `alertdialog`, which a press on the backdrop doesn't close.

## Sub-features

- `dlg-focus`: the trigger opens the dialog by press or Enter, focus lands on the `initialFocus` part, or on the dialog itself when its header has Close, or else on the first control. Tab and Shift+Tab wrap inside.
- `dlg-dismiss`: Escape, a backdrop press, Cancel and the header's Close each close the dialog, change nothing else, and return focus to the trigger.
- `dlg-confirm`: the confirm button closes the dialog and applies its action.
- `dlg-form`: with `purpose: "form"`, a backdrop press keeps the dialog and its draft. Save commits the draft, and Escape discards it.
- `dlg-alert`: a backdrop press keeps an `AlertDialog` open. Escape and both of its buttons close it.

## How to get to it (user POV)

- `${URL}components/dialog`. Sources are in `site/showcase/dialog/examples/`.
  - "Confirm" (`DialogConfirm.ts`): `button "Trash folder"` opens `dialog "Trash folder?"`, with Close, Cancel and Move to Trash. Confirming shows the text `Moved to Trash` beside the trigger.
  - "Form" (`DialogForm.ts`): `button "Rename"` opens `dialog "Rename folder"`, with `textbox "Name"`, Cancel and Save. The saved name, first `model-001`, shows beside the trigger.
  - "Alert dialog" (`AlertDialogConfirm.ts`): `button "Discard changes"` opens `alertdialog "Discard unsaved changes?"`, with Keep editing and Discard.
- Browser test: `test/dialog.test.ts`, page `test/dialog-client/index.html?purpose=info|form`. It writes `open=<bool>` to an `<output>`. It covers only the backdrop press for both purposes and Escape for `form`. `test/dialog-opening.test.ts`, page `test/dialog-client/opening.html?kind=alertdialog|field`, covers the opening focus and Escape with Close's tooltip, for `Dialog`, `AlertDialog` and `Drawer`. Neither covers the Tab loop.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/dialog"`. Each recipe reloads the page itself.

**Open by keyboard, first focus and the Tab loop.** Returns `["Trash folder?","Close","Cancel","Move to Trash","Close","Move to Trash"]`: the dialog itself first, four Tabs that wrap, then one Shift+Tab that wraps back.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const focused = async (label) => { await page.waitForFunction((l) => { const a = document.activeElement; return (a.labels?.[0]?.textContent || a.ariaLabel || a.textContent) === l; }, label, { timeout: 3000 }); return label; };
  const trigger = page.getByRole("button", { name: "Trash folder", exact: true });
  const dialog = page.getByRole("dialog", { name: "Trash folder?", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  await page.waitForFunction(() => document.activeElement?.role === "dialog", undefined, { timeout: 3000 });
  const seen = [await page.evaluate(() => document.getElementById(document.activeElement.getAttribute("aria-labelledby")).textContent)];
  for (const [key, label] of [["Tab", "Close"], ["Tab", "Cancel"], ["Tab", "Move to Trash"], ["Tab", "Close"], ["Shift+Tab", "Move to Trash"]]) {
    await page.keyboard.press(key);
    seen.push(await focused(label));
  }
  return seen;
}'
```

**Dismiss four ways.** Returns `[["escape",0],["backdrop",0],["cancel",0],["close",0]]`. Each number counts `Moved to Trash` texts, so 0 means the dismiss did not confirm. The recipe times out if a way doesn't close the dialog or doesn't return focus.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("button", { name: "Trash folder", exact: true });
  const dialog = page.getByRole("dialog", { name: "Trash folder?", exact: true });
  const ways = {
    escape: () => page.keyboard.press("Escape"),
    backdrop: () => page.mouse.click(5, 5),
    cancel: () => dialog.getByRole("button", { name: "Cancel", exact: true }).click(),
    close: () => dialog.getByRole("button", { name: "Close", exact: true }).click(),
  };
  const seen = [];
  for (const [way, dismiss] of Object.entries(ways)) {
    await trigger.click();
    await dialog.waitFor();
    await page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
    await dismiss();
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.textContent === "Trash folder");
    seen.push([way, await page.getByText("Moved to Trash", { exact: true }).count()]);
  }
  return seen;
}'
```

**Confirm.** Returns `[0,1,"Moved to Trash"]`: the count before, the count after, and the text.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const moved = page.getByText("Moved to Trash", { exact: true });
  await page.getByRole("button", { name: "Trash folder", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Trash folder?", exact: true });
  await dialog.waitFor();
  const before = await moved.count();
  await dialog.getByRole("button", { name: "Move to Trash", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.textContent === "Trash folder");
  return [before, await moved.count(), await moved.textContent()];
}'
```

**Form.** Returns `[true,"model-002","model-001","model-002","model-002","model-002"]`. The first three values follow Enter in the field and a backdrop press: the dialog is still open, the draft is kept, and the saved name is unchanged. The last three are the name after Save, the name after a `model-003` draft closed by Escape, and the field on the next open.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("button", { name: "Rename", exact: true });
  const dialog = page.getByRole("dialog", { name: "Rename folder", exact: true });
  const field = dialog.getByRole("textbox", { name: "Name", exact: true });
  const shown = () => page.locator("button[data-dialog-trigger=dialog-form]").evaluate((b) => b.parentElement.firstElementChild.textContent);
  const open = async () => {
    await trigger.click();
    await dialog.waitFor();
    await page.waitForFunction(() => document.activeElement?.tagName === "INPUT");
  };
  const closed = async () => {
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.textContent === "Rename");
  };
  await open();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("model-002");
  await page.keyboard.press("Enter");
  await page.mouse.click(5, 5);
  await page.waitForTimeout(300);
  const seen = [await dialog.isVisible(), await field.inputValue(), await shown()];
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await closed();
  seen.push(await shown());
  await open();
  await field.fill("model-003");
  await page.keyboard.press("Escape");
  await closed();
  seen.push(await shown());
  await open();
  seen.push(await field.inputValue());
  return seen;
}'
```

**Alert dialog.** Returns `[true,"closed","closed","closed"]`: still open after a backdrop press, then closed by Escape, Keep editing and Discard. First focus is on Keep editing each time.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("button", { name: "Discard changes", exact: true });
  const dialog = page.getByRole("alertdialog", { name: "Discard unsaved changes?", exact: true });
  const open = async () => {
    await trigger.click();
    await dialog.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === "Keep editing");
  };
  const closed = async () => {
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.textContent === "Discard changes");
    return "closed";
  };
  await open();
  await page.mouse.click(5, 5);
  await page.waitForTimeout(300);
  const seen = [await dialog.isVisible()];
  await page.keyboard.press("Escape");
  seen.push(await closed());
  for (const name of ["Keep editing", "Discard"]) {
    await open();
    await dialog.getByRole("button", { name, exact: true }).click();
    seen.push(await closed());
  }
  return seen;
}'
```

- **Read the messages.** `list_entries` with `"filter":"messages"` and `"limit":100` shows, on the example's instance (path ending `Example[dialog/confirm]/DialogConfirm[]`, `Example[dialog/form]/DialogForm[]` or `Example[dialog/alert]/AlertDialogConfirm[]`), `RequestedOpen` on open and `RequestedClose` on a dismiss. Confirm logs `ConfirmedTrash` there and Save logs `Saved`, each with no `RequestedClose`. The kit's instance is the same path plus `/Dialog[]`, for the alert dialog too. It shows `ShowedPortal` and `RenderedFirstFrame` on open, then `PressedEscape`, `PressedOutside` or `ClickedClose`, then `FinishedTransition` once the exit ends.
- **Read the key.** `get_entry` on `PressedEscape` shows the emitted event `{"_tag": "RequestedClose", "reason": "escape-key"}` and the Model's `"closeMethod": "keyboard"`. A backdrop press on Confirm shows `PressedOutside` with `"reason": "outside-press"`.
- **End state.** After Confirm, `get_state` on `DialogConfirm[]` returns `{"open": false, "trashed": true}`, and on its `Dialog[]` it returns `"mounted": false`. After the form recipe, `DialogForm[]` returns `{"open": true, "name": "model-002", "draft": "model-002"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/dialog.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/dialog.test.ts test/dialog-opening.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only Dialog`: 23 cases, all matching.

## Gotchas

- A backdrop press on the form or alert dialog logs no row at all. The kit's listener checks `dismissible` before it sends `PressedOutside`. To confirm why, read `"disablePointerDismissal": true` in the `Dialog[]` instance's `props`.
- Enter in the form's Name field does nothing: the dialog stays open and the name isn't saved. The example draws no `<form>` and only the Save button sends `Saved`.
- Discard in the alert example only closes the dialog, as Keep editing does. Both are the kit's `close` part, so the page shows no outcome text to assert.
- One Escape closes the Confirm dialog, however it was opened, because focus opens on the dialog and not on Close (`src/Dialog.ts`, `drawContent`). Once a Tab or a hover shows Close's tooltip, the first Escape closes only the tooltip.
- While a dialog is closing it is still visible. Wait for `state: "hidden"` before you assert that it closed.
- Every path on this site contains `Drawer[]/Dialog[]`, the app shell's own drawer, which also logs `ChangedNested` when an example's dialog opens or closes. Match on the end of the path.
- A dialog closes only when the caller changes `open` after `RequestedClose`. If `RequestedClose` is logged and the dialog stays, the caller refused it.
- The behavior comes from the kit's `Dialog` and `AlertDialog` (`node_modules/effect/src/ui/kit/Dialog.ts` and `AlertDialog.ts`, whose JSDoc documents it). The port is `src/Dialog.ts`, which holds both and turns `purpose: "form"` into `disablePointerDismissal`. Don't edit `node_modules`.
