# Tooltip

A short text hint on a button or link. Hover shows it after a delay, keyboard focus shows it at once, and leaving, Escape, a press on the trigger or a press outside hides it.

## Sub-features

- `tt-hover`: hover opens the tooltip after `delay`, 600 ms by default. The pointer can move onto the popup without closing it. Leaving both closes it.
- `tt-focus`: keyboard focus opens it with no delay and holds it open when the pointer leaves. Tab away closes it.
- `tt-escape`: Escape closes it while the pointer is still on the trigger. It opens again after the pointer leaves and comes back. In a dialog, the first Escape closes only the tooltip.
- `tt-press`: activating the trigger (click or Enter) closes it, and so does a mouse press outside.
- `tt-describe`: a tooltip that adds to the trigger's name is its `aria-describedby` target with `role="tooltip"`, in the page even while closed. One that repeats the name is neither.
- `tt-side`: `side` places the popup, and it flips to the opposite side when there is no room.

## How to get to it (user POV)

- `${URL}components/tooltip`, example "Delay" (buttons `Default delay` and `No delay`). Source: `site/showcase/tooltip/examples/TooltipDelay.ts`. Texts: "Opens after 600 ms" and "Opens at once".
- Example "Sides" (buttons `top`, `bottom`, `left`, `right`). Source: `TooltipSides.ts`. Text: `Shown on the <side>`.
- Example "Icon buttons" (`Copy`, `Download`, `Move to Trash`). Source: `TooltipIconButtons.ts`. Each text repeats its button's name.
- Browser test: `test/tooltip.test.ts`, page `test/tooltip-client/index.html`. It covers the description, hover and Escape. `test/tooltip-escape.test.ts`, page `test/tooltip-escape-client/index.html?place=dialog|alertdialog|pane|menu`, covers Escape in a dialog, under a page shortcut that cancels it, and as it closes a `MoreMenu`. Neither covers the press or the side.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/tooltip"`. Each recipe parks the pointer and reloads for itself.

- **Hover, cross to the popup, leave.** Returns `[false,true,true,false]`: closed right after the hover, opened no sooner than 600 ms, still open on the popup, closed after leaving.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "Default delay", exact: true });
    const tip = page.getByRole("tooltip", { name: "Opens after 600 ms", exact: true });
    await button.scrollIntoViewIfNeeded();
    const start = Date.now();
    await button.hover();
    const early = await tip.isVisible();
    await tip.waitFor();
    const waited = Date.now() - start >= 600;
    await tip.hover();
    await page.evaluate(() => new Promise((done) => setTimeout(done, 300)));
    const onPopup = await tip.isVisible();
    await page.mouse.move(0, 0);
    await tip.waitFor({ state: "hidden" });
    return [early, waited, onPopup, await tip.isVisible()];
  }'
  ```

- **Keyboard focus.** Returns `[true,"focus",true,"dismiss","No delay"]`: opened in under 600 ms, `data-instant="focus"`, held while the pointer came and went, then Tab moved to the next tooltip and Enter closed it with focus still on the button.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "Default delay", exact: true });
    const tip = page.getByRole("tooltip", { name: "Opens after 600 ms", exact: true });
    const next = page.getByRole("tooltip", { name: "Opens at once", exact: true, includeHidden: true });
    await page.getByRole("tablist", { name: "Delay", exact: true }).getByRole("tab", { name: "Preview", exact: true }).focus();
    const start = Date.now();
    await page.keyboard.press("Tab");
    await tip.waitFor();
    const instant = Date.now() - start < 600;
    const why = await tip.getAttribute("data-instant");
    await button.hover();
    await page.mouse.move(0, 0);
    await page.evaluate(() => new Promise((done) => setTimeout(done, 300)));
    const held = await tip.isVisible();
    await page.keyboard.press("Tab");
    await next.waitFor();
    await tip.waitFor({ state: "hidden" });
    await page.keyboard.press("Enter");
    await next.waitFor({ state: "hidden" });
    return [instant, why, held, await next.getAttribute("data-instant"), await page.evaluate(() => document.activeElement.textContent)];
  }'
  ```

- **Escape.** Returns `["dismiss",true,true]`: `data-instant="dismiss"`, the pointer still on the button after the close, and open again after a second hover.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "No delay", exact: true });
    const tip = page.getByRole("tooltip", { name: "Opens at once", exact: true, includeHidden: true });
    await button.hover();
    await tip.waitFor();
    await page.keyboard.press("Escape");
    await tip.waitFor({ state: "hidden" });
    const why = await tip.getAttribute("data-instant");
    const hovered = await button.evaluate((el) => el.matches(":hover"));
    await page.mouse.move(0, 0);
    await button.hover();
    await tip.waitFor();
    return [why, hovered, await tip.isVisible()];
  }'
  ```

- **Escape in a dialog.** The dialog header's Close button has a tooltip, so this runs on `${URL}components/dialog` (`$B goto` it first). Returns `[[false,true],[false,false]]`, each `[tooltip shows, dialog shows]`: the first Escape closes the tooltip, the second the dialog.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    await page.getByRole("button", { name: "Trash folder", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Trash folder?", exact: true });
    await dialog.waitFor();
    await dialog.getByRole("button", { name: "Close", exact: true }).hover();
    const tip = page.locator(".astryx-tooltip").filter({ hasText: /^Close$/ });
    await tip.waitFor();
    const seen = [];
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("Escape");
      await page.evaluate(() => new Promise((done) => setTimeout(done, 700)));
      seen.push([await tip.isVisible(), await dialog.isVisible()]);
    }
    return seen;
  }'
  ```

- **Press the trigger, press outside.** Returns `["dismiss",false]`. The outside press closes a tooltip that keyboard focus holds open.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const button = page.getByRole("button", { name: "No delay", exact: true });
    const tip = page.getByRole("tooltip", { name: "Opens at once", exact: true, includeHidden: true });
    await button.hover();
    await tip.waitFor();
    await button.click();
    await tip.waitFor({ state: "hidden" });
    const afterClick = await tip.getAttribute("data-instant");
    await page.getByRole("button", { name: "Default delay", exact: true }).focus();
    await page.keyboard.press("Tab");
    await tip.waitFor();
    await page.mouse.click(1, 1);
    await tip.waitFor({ state: "hidden" });
    return [afterClick, await tip.isVisible()];
  }'
  ```

- **Description.** Returns `[true,false,null,0,1,null]`: "Default delay" points at its closed, hidden tooltip. "Copy" has no `aria-describedby`, its popup is in the page only while open, and that popup has no role.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const describedBy = (name) =>
      page.getByRole("button", { name, exact: true }).getAttribute("aria-describedby");
    const closed = page.getByRole("tooltip", { name: "Opens after 600 ms", exact: true, includeHidden: true });
    await closed.waitFor({ state: "attached" });
    const linked = (await describedBy("Default delay")) === (await closed.getAttribute("id"));
    const copy = page.getByRole("button", { name: "Copy", exact: true });
    const popup = page.locator(".astryx-tooltip").filter({ hasText: /^Copy$/ });
    const before = await popup.count();
    await copy.hover();
    await popup.waitFor();
    return [linked, await closed.isVisible(), await describedBy("Copy"), before, await popup.count(), await popup.getAttribute("role")];
  }'
  ```

- **Sides.** Returns `[["top","top","top"],["bottom","bottom","bottom"],["left","left","left"],["right","right","right"],["bottom","top","top"]]`, each `[side asked, data-side, where the boxes are]`. The last row scrolls `bottom` to the viewport's end, so it flips.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.mouse.move(0, 0);
    await page.reload();
    const seen = [];
    const read = async (side, block) => {
      const button = page.getByRole("button", { name: side, exact: true });
      const tip = page.getByRole("tooltip", { name: `Shown on the ${side}`, exact: true });
      await page.mouse.move(0, 0);
      await button.evaluate((el, to) => el.scrollIntoView({ block: to }), block);
      await button.hover();
      await tip.waitFor();
      const b = await button.boundingBox();
      const t = await tip.boundingBox();
      const at = t.y + t.height <= b.y ? "top" : t.y >= b.y + b.height ? "bottom" : t.x + t.width <= b.x ? "left" : t.x >= b.x + b.width ? "right" : "over";
      seen.push([side, await tip.getAttribute("data-side"), at]);
    };
    for (const side of ["top", "bottom", "left", "right"]) await read(side, "center");
    await read("bottom", "end");
    return seen;
  }'
  ```

- **Read the messages.** `list_entries` with `"filter":"messages"` shows, for a hover on the instance whose path ends `TooltipDelay[]/AstryxTooltip[default]/Tooltip[]`: `EnteredTrigger`, `WaitBeforeOpening started`, `CompletedWaitBeforeOpening`, then `RequestedOpenTooltip` on the port's instance (path ending `AstryxTooltip[default]`), then `ShowedPositioner` and `ChangedPlacement`. Leaving shows `LeftTrigger`, `LeftHoverArea`, `CompletedWaitBeforeClosing`, `RequestedCloseTooltip` and `ChangedMovement`. Reaching the popup shows `ReturnedToHoverArea`.
- **Read the Escape.** It logs `PressedEscapeTooltip` on `AstryxTooltip[instant]`, then the kit's `PressedEscape` on its `Tooltip[]` child, then `RequestedCloseTooltip` on the port's instance, `causedBy` the `PressedEscape`. When a page shortcut cancels the key, the kit's `PressedEscape` is absent and `RequestedCloseTooltip` has `causedBy` null.
- **End state.** `get_state` on `AstryxTooltip[instant]` returns the Model `{"open": true, "escaping": false}` or the same with `"open": false`. On its `Tooltip[]` child, the Model has `onTrigger`, `inArea`, `focused`, `instant` and `placement`.
- **Proof.** `$B screenshot --filename .verify/$RUN/tooltip.png` while it is open, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/tooltip.test.ts test/tooltip-escape.test.ts`: 5 tests.
- **Look.** `vp run parity --only Tooltip`: 12 cases. `tooltip-end-flip`, `tooltip-side-end` and `tooltip-side-start` differ as expected.

## Gotchas

- The port has two `keydown` subscriptions while the tooltip is open (`src/Tooltip.ts`, `subscriptions`). The capture one records that Escape went down. The bubble one closes the tooltip only if something cancelled that Escape, since the kit then ignores it. The kit takes every other Escape and cancels it, so a dialog around the tooltip stays open.
- `getByRole("tooltip")` finds only an open tooltip. Add `includeHidden: true` to read a closed one's attributes. In "Icon buttons" the popup has no role, so use `.astryx-tooltip` with its text.
- Playwright keeps the pointer where it was across a reload. A `hover()` on the spot it already occupies sends no new enter, so the tooltip stays closed. Park the pointer at `0, 0` first.
- A Preview tab sits between two examples in the Tab order. To reach "Default delay" by keyboard, focus the "Delay" example's Preview tab and press Tab once.
- The `bottom` tooltip shows on top if `hover()` scrolled its button to the viewport's end. That is the flip, not a bug. Center the button first.
- The behavior comes from the kit's `Tooltip`. The port holds `open`, grants each request, and decides `describesTrigger` from the trigger's name.
