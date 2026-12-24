# InfoTip

A small "i" button with help text. Hover and keyboard focus preview the help, and a press pins it open until Escape, a second press, a press outside or focus leaving.

## Sub-features

- `it-hover`: hover previews the help after 600 ms. The pointer can move onto the popup. Leaving closes the preview.
- `it-focus`: keyboard focus previews it at once. Enter or Space pins and unpins it. Tab away closes a pinned tip.
- `it-pin`: a click pins it at once, and it outlasts the pointer. A second click closes it.
- `it-dismiss`: Escape, a press outside, and moving focus to a field each close a pinned tip and end the pin.
- `it-single`: pressing another tip closes the pinned one, since that is a press outside.
- `it-describe`: the help is the button's `aria-describedby` target with `role="tooltip"`, in the page even while closed.

## How to get to it (user POV)

- `${URL}components/info-tip`, example "Beside a field label" (`button "About the SKU"` before `textbox "SKU"`). Source: `site/showcase/info-tip/examples/InfoTipFieldLabel.ts`. Text: "Editors can change the SKU; viewers cannot."
- Example "Beside a metric" (`button "About this metric"`). Source: `InfoTipMetric.ts`.
- Example "Sizes" (four buttons, all named `More information`, in the order xsm, sm, md, lg). Source: `InfoTipSizes.ts`. Text: `The <size> icon`.
- Browser test: `test/info-tip.test.ts`, page `test/info-tip-client/index.html`. It covers hover, the pin, Escape, the second press, focus with Enter, and a press outside.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/info-tip"`. Each recipe parks the pointer and reloads for itself.
- `aria-expanded` on the button says whether the tip is pinned, not whether the help shows.

- **Hover preview.** Returns `[true,"false",true,false]`: opened no sooner than 600 ms, not pinned, still open on the popup, closed after leaving.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "About the SKU", exact: true });
    const help = page.getByRole("tooltip", { name: "Editors can change the SKU; viewers cannot.", exact: true });
    const start = Date.now();
    await button.hover();
    await help.waitFor();
    const waited = Date.now() - start >= 600;
    const expanded = await button.getAttribute("aria-expanded");
    await help.hover();
    await page.evaluate(() => new Promise((done) => setTimeout(done, 300)));
    const onPopup = await help.isVisible();
    await page.mouse.move(0, 0);
    await help.waitFor({ state: "hidden" });
    return [waited, expanded, onPopup, await help.isVisible()];
  }'
  ```

- **Keyboard.** Returns `[true,"false","true","false","true","false"]`: focus opened it in under 600 ms unpinned, Enter pinned it, Space closed it, Enter pinned it again, and Tab closed it and ended the pin.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "About the SKU", exact: true });
    const help = page.getByRole("tooltip", { name: "Editors can change the SKU; viewers cannot.", exact: true });
    await page.getByRole("textbox", { name: "SKU", exact: true }).click();
    const start = Date.now();
    await page.keyboard.press("Shift+Tab");
    await help.waitFor();
    const seen = [Date.now() - start < 600, await button.getAttribute("aria-expanded")];
    for (const key of ["Enter", "Space"]) {
      await page.keyboard.press(key);
      await page.waitForFunction(([el, was]) => el.getAttribute("aria-expanded") !== was, [await button.elementHandle(), seen.at(-1)]);
      seen.push(await button.getAttribute("aria-expanded"));
    }
    await help.waitFor({ state: "hidden" });
    await page.keyboard.press("Enter");
    await help.waitFor();
    seen.push(await button.getAttribute("aria-expanded"));
    await page.keyboard.press("Tab");
    await help.waitFor({ state: "hidden" });
    return [...seen, await button.getAttribute("aria-expanded")];
  }'
  ```

- **Pin by click.** Returns `["true",true,"false"]`: pinned, still open 1 s after the pointer left, closed by the second click.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "About the SKU", exact: true });
    const help = page.getByRole("tooltip", { name: "Editors can change the SKU; viewers cannot.", exact: true });
    await button.click();
    await help.waitFor();
    const pinned = await button.getAttribute("aria-expanded");
    await page.mouse.move(0, 0);
    await page.evaluate(() => new Promise((done) => setTimeout(done, 1000)));
    const outlasts = await help.isVisible();
    await button.click();
    await help.waitFor({ state: "hidden" });
    return [pinned, outlasts, await button.getAttribute("aria-expanded")];
  }'
  ```

- **Dismiss a pinned tip.** Returns `["true","false","true","false","true","false"]`, one pinned and closed pair each for Escape, a press outside, and a click into the SKU field.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "About the SKU", exact: true });
    const help = page.getByRole("tooltip", { name: "Editors can change the SKU; viewers cannot.", exact: true });
    const seen = [];
    for (const close of [
      () => page.keyboard.press("Escape"),
      () => page.mouse.click(1, 1),
      () => page.getByRole("textbox", { name: "SKU", exact: true }).click(),
    ]) {
      await button.click();
      await help.waitFor();
      seen.push(await button.getAttribute("aria-expanded"));
      await close();
      await help.waitFor({ state: "hidden" });
      seen.push(await button.getAttribute("aria-expanded"));
    }
    return seen;
  }'
  ```

- **One pinned tip at a time.** Returns `["false","false","false","true"]`: pinning lg closed xsm.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const buttons = page.getByRole("button", { name: "More information", exact: true });
    const help = (size) => page.getByRole("tooltip", { name: `The ${size} icon`, exact: true });
    await buttons.nth(0).click();
    await help("xsm").waitFor();
    await buttons.nth(3).click();
    await help("lg").waitFor();
    await help("xsm").waitFor({ state: "hidden" });
    return await buttons.evaluateAll((els) => els.map((el) => el.getAttribute("aria-expanded")));
  }'
  ```

- **Description.** Returns `[[true,false],[true,false],[true,false],4]`: each button points at its own help, which is hidden, and four buttons share the default name.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const read = async (name, text) => {
      const button = page.getByRole("button", { name, exact: true }).first();
      const help = page.getByRole("tooltip", { name: text, exact: true, includeHidden: true });
      await help.waitFor({ state: "attached" });
      return [(await button.getAttribute("aria-describedby")) === (await help.getAttribute("id")), await help.isVisible()];
    };
    return [
      await read("About the SKU", "Editors can change the SKU; viewers cannot."),
      await read("About this metric", "Units sold over units received, over the last 30 days."),
      await read("More information", "The xsm icon"),
      await page.getByRole("button", { name: "More information", exact: true }).count(),
    ];
  }'
  ```

- **Read the press.** `list_entries` with `"filter":"messages"` shows, on the instance whose path ends `InfoTipFieldLabel[]/AstryxInfoTip[]/Tooltip[]`, `EnteredTrigger`, `WaitBeforeOpening started` and `FocusedTrigger`, then `PressedInfoTip` on the port's instance (path ending `AstryxInfoTip[]`), then `ShowedPositioner` and `ChangedPlacement`. `get_entry` on `PressedInfoTip` shows the source `click` and the Model `{"shown": true, "pinned": true}`.
- **End state.** `get_state` on `AstryxInfoTip[]` returns `{"shown": true, "pinned": true}` while pinned and `{"shown": false, "pinned": false}` after the second click. While pinned, the `Tooltip[]` child's props have `"closeDelay": 9007199254740991` and `"closeOnClick": false`.
- **Proof.** `$B screenshot --filename .verify/$RUN/info-tip.png` while it is pinned, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/info-tip.test.ts`: 1 test.
- **Look.** `vp run parity --only InfoTip`: 9 cases, all matching.

## Gotchas

- When the pointer leaves a pinned tip, the log shows `LeftHoverArea` and `WaitBeforeClosing started`, yet nothing closes. The port makes that wait endless (`PINNED_CLOSE_DELAY` in `src/InfoTip.ts`). That is by design.
- A click on a previewed tip pins it instead of closing it. A plain Tooltip closes on that click.
- `getByRole("tooltip")` finds only an open tip. Add `includeHidden: true` to read a closed one.
- `More information` matches four buttons. Use `.nth()`, or find the tip by its text.
- Playwright keeps the pointer where it was across a reload, so park it at `0, 0` before a hover journey.
- The preview comes from the kit's `Tooltip` (`node_modules/effect/src/ui/kit/Tooltip.ts`). The pin is the port's own (`src/InfoTip.ts`). InfoTip leaves Escape to the kit, so inside a dialog the first Escape closes only the tip, as with [Tooltip](./tooltip.md). Unlike Tooltip, an Escape that a page shortcut cancels doesn't close it.
