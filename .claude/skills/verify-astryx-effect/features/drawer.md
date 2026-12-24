# Drawer

A side panel that slides in over the page. In the example, each table row's Details button opens it on that member. It is modal: focus moves in and stays in, and Escape, the scrim, the close button or a swipe toward its edge ask it to close. Focus then goes back to the button that opened it.

## Sub-features

- `dr-open`: a row's Details button opens the drawer on that row, by click or Enter, and focus lands on its Close button.
- `dr-trap`: Tab and Shift+Tab stay in the drawer, and the page behind is `inert`.
- `dr-dismiss`: Escape, the Close button and a press on the scrim each close it, and focus returns to the row's button.
- `dr-switch`: another row's details open after a dismiss, or while the first drawer still slides out.
- `dr-swipe`: a drag to the right past half the width closes it. A short, slow drag slides it back.

## How to get to it (user POV)

- `${URL}components/drawer`, example "Row details": a table with a `button "Details"` in each row. The open drawer is `dialog "Details: <name>"`, 360px wide, on the right. Source: `site/showcase/drawer/examples/DrawerRowDetails.ts`. Rows: Ada Lovelace, Grace Hopper, Alan Turing.
- The three buttons share one name. Reach one through its row: `getByRole("row", { name: /Grace Hopper/ })`.
- Browser test: `test/drawer.test.ts`, page `test/drawer-client/index.html`. `button "Show details"` opens `dialog "Details"`, and an `<output>` holds `open=<value>`. It covers focus in, the resting place, Escape and focus back. It has no case for the scrim, the trap, a swipe or a switch.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/drawer"`. Each recipe reloads the page itself. No `dialog` shows.
- The viewport is the CLI's default, 1280x720.

- **Open, then close by keyboard.** Returns `["Close",true,"Close",true]`: focus on Close after a click, focus back on the row after Escape, then the same after Enter opens it and Enter on Close closes it.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const row = page.getByRole("row", { name: /Grace Hopper/ }).getByRole("button", { name: "Details", exact: true });
    const drawer = page.getByRole("dialog", { name: "Details: Grace Hopper", exact: true });
    const active = () => page.evaluate(() => document.activeElement.getAttribute("aria-label") ?? document.activeElement.textContent);
    const focusInside = () => page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
    await row.click();
    await drawer.waitFor();
    await focusInside();
    const opened = await active();
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "detached" });
    const back = await row.evaluate((el) => el === document.activeElement);
    await page.keyboard.press("Enter");
    await drawer.waitFor();
    await focusInside();
    const byKeyboard = await active();
    await page.keyboard.press("Enter");
    await drawer.waitFor({ state: "detached" });
    return [opened, back, byKeyboard, await row.evaluate((el) => el === document.activeElement)];
  }'
  ```

- **Focus trap.** Returns `[["Close","Close","Close","Close"],true]`. Close is the drawer's only tab stop, so every Tab lands on it again. The last value says that the row's button is inside an `inert` element.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const row = page.getByRole("row", { name: /Grace Hopper/ }).getByRole("button", { name: "Details", exact: true });
    await row.click();
    await page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
    const stops = [];
    for (const key of ["Tab", "Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      stops.push(await page.evaluate(() => document.activeElement.closest("[role=dialog]") !== null && document.activeElement.getAttribute("aria-label")));
    }
    return [stops, await row.evaluate((el) => el.closest("[inert]") !== null)];
  }'
  ```

- **Scrim press, then another row.** Returns `[[0,true],["Alan Turing",true],true]`: the press on the scrim closes the drawer and focus returns to Ada's button. Alan's button then opens his details, and Escape returns focus to Alan's button, not Ada's.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const row = (name) => page.getByRole("row", { name }).getByRole("button", { name: "Details", exact: true });
    const drawer = (name) => page.getByRole("dialog", { name: `Details: ${name}`, exact: true });
    const focusInside = () => page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
    const focused = (name) => row(name).evaluate((el) => el === document.activeElement);
    await row(/Ada Lovelace/).click();
    await drawer("Ada Lovelace").waitFor();
    await focusInside();
    const box = await page.getByRole("cell", { name: "Alan Turing", exact: true }).boundingBox();
    await page.mouse.click(box.x + 10, box.y + box.height / 2);
    await drawer("Ada Lovelace").waitFor({ state: "detached" });
    const closed = [await page.getByRole("dialog").count(), await focused(/Ada Lovelace/)];
    await row(/Alan Turing/).click();
    await drawer("Alan Turing").waitFor();
    await focusInside();
    const next = [await drawer("Alan Turing").getByRole("heading").textContent(), await drawer("Alan Turing").getByText("alan@example.com", { exact: true }).isVisible()];
    await page.keyboard.press("Escape");
    await drawer("Alan Turing").waitFor({ state: "detached" });
    return [closed, next, await focused(/Alan Turing/)];
  }'
  ```

- **Switch during the slide out.** Returns `[1,true]`: one dialog shows, now Grace's, and a second Escape, after one for the Close button's tooltip, returns focus to Grace's button.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const row = (name) => page.getByRole("row", { name }).getByRole("button", { name: "Details", exact: true });
    const drawer = page.getByRole("dialog", { name: "Details: Grace Hopper", exact: true });
    await row(/Ada Lovelace/).click();
    await page.waitForFunction(() => {
      const el = document.querySelector("[role=dialog]");
      return el?.contains(document.activeElement) && !("startingStyle" in el.dataset) && el.getAnimations().length === 0;
    });
    await page.keyboard.press("Escape");
    // Focus is back in the table while the first drawer still slides out.
    await page.waitForFunction(() => document.querySelector("[role=dialog][data-ending-style]") && document.activeElement?.closest("tr"));
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await drawer.waitFor();
    await page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
    const open = await page.getByRole("dialog").count();
    // Opened by keyboard, so the first Escape closes the Close button's tooltip.
    const tip = page.locator(".astryx-tooltip:visible");
    await tip.waitFor();
    await page.keyboard.press("Escape");
    await tip.waitFor({ state: "hidden" });
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "detached" });
    return [open, await row(/Grace Hopper/).evaluate((el) => el === document.activeElement)];
  }'
  ```

- **Swipe.** Returns `[1,true]`: a 60px drag leaves the drawer open, a 240px drag closes it, and focus returns to the row's button.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const row = page.getByRole("row", { name: /Grace Hopper/ }).getByRole("button", { name: "Details", exact: true });
    const drawer = page.getByRole("dialog", { name: "Details: Grace Hopper", exact: true });
    const atRest = () => page.waitForFunction(() => {
      const el = document.querySelector("[role=dialog]");
      return el && !("startingStyle" in el.dataset) && !("swiping" in el.dataset) && el.getAnimations().length === 0 && el.getBoundingClientRect().right === innerWidth;
    });
    const drag = async (dx) => {
      await page.mouse.move(960, 500);
      await page.mouse.down();
      await page.mouse.move(960 + dx, 500, { steps: 10 });
      await page.waitForTimeout(500);
      await page.mouse.up();
    };
    await row.click();
    await atRest();
    await drag(60);
    await atRest();
    const kept = await drawer.count();
    await drag(240);
    await drawer.waitFor({ state: "detached" });
    return [kept, await row.evaluate((el) => el === document.activeElement)];
  }'
  ```

- **Read the open.** `list_entries` with `"filter":"messages"` shows `PressedDetails` on the instance whose path ends `Example[drawer/row-details]/DrawerRowDetails[]`. Next come `ShowedPortal`, `RenderedFirstFrame` and `FinishedTransition` on `DrawerRowDetails[]/Drawer[]/Dialog[]`, and `Measured` and `SettledDialog` on `DrawerRowDetails[]/Drawer[]`.
- **Read the dismiss.** Escape logs `PressedEscape` on `DrawerRowDetails[]/Drawer[]/Dialog[]`, then `RequestedCloseDialog` on `DrawerRowDetails[]/Drawer[]` and `RequestedClose` on `DrawerRowDetails[]`, both with `causedBy` set to the seq of `PressedEscape`. `get_entry` on `PressedEscape` shows the event `{"_tag": "RequestedClose", "reason": "escape-key"}` and the source mount `TrackDialog`, not a `keydown`. A scrim press logs `PressedOutside` in its place. A swipe logs `StartedSwipe` and `ReleasedSwipe` on `DrawerRowDetails[]/Drawer[]`, and `RequestedClose` follows only the release that closes.
- **End state.** `get_state` on `DrawerRowDetails[]` returns `{"open": true, "picked": "grace"}` while open and `{"open": false, "picked": "grace"}` after Escape. The port has no instance of its own: `Drawer[]` and `Dialog[]` are the kit's. On `Drawer[]`, `get_state` shows the props that the port passed, `{"open": true, "swipeDirection": "right"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/drawer.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/drawer.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only Drawer`: 12 cases. `drawer-header-close` differs as expected, because the kit focuses the close button and its tooltip opens.

## Gotchas

- Observed, and probably a port bug: the drawer's text can't be selected by dragging to the right with a mouse. The drag swipes the drawer instead, and a long one closes it. This recipe returns `[true,""]` (`data-swiping` is set and nothing is selected), and then the drawer closes. The kit keeps a mouse swipe off its `content` part (`node_modules/effect/src/ui/kit/Drawer.ts`, "Swipes"), but `src/Drawer.ts` draws its content in a plain `<div>` and never uses `drawer.content`. Double-click and a drag to the left do select text.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const drawer = page.getByRole("dialog", { name: "Details: Grace Hopper", exact: true });
    await page.getByRole("row", { name: /Grace Hopper/ }).getByRole("button", { name: "Details", exact: true }).click();
    await page.waitForFunction(() => {
      const el = document.querySelector("[role=dialog]");
      return el && !("startingStyle" in el.dataset) && el.getAnimations().length === 0 && el.getBoundingClientRect().right === innerWidth;
    });
    const mail = await drawer.getByText("grace@example.com", { exact: true }).boundingBox();
    const y = mail.y + mail.height / 2;
    await page.mouse.move(mail.x + 1, y);
    await page.mouse.down();
    await page.mouse.move(mail.x + 100, y, { steps: 10 });
    const during = await page.evaluate(() => [document.querySelector("[role=dialog]").hasAttribute("data-swiping"), String(getSelection())]);
    await page.mouse.move(mail.x + 220, y, { steps: 10 });
    await page.waitForTimeout(500);
    await page.mouse.up();
    await drawer.waitFor({ state: "detached" });
    return during;
  }'
  ```

- The site's app shell has a `Drawer` for its nav, and the whole page is drawn inside it. Every path starts `/App/AstryxAppShell[]/Drawer[]/Dialog[]`. Take the instances after `DrawerRowDetails[]`. The shell's two also log `ChangedNested` when the example's drawer opens, closes or swipes. That is noise.
- At rest the drawer covers the Details buttons, at 1280, 1600 and 1920px wide alike. A mouse press at a button's place hits the drawer and does nothing, so press the scrim to the left of it, such as on a name cell. During the slide in the button's place is still scrim, so an early press there closes the drawer.
- The page behind is `inert`, but `getByRole` still finds its three Details buttons. A match doesn't mean that the user can reach the button.
- Focus moves in shortly after the dialog appears, and goes back to the row shortly after the close starts, while the drawer still slides out. Wait for focus with `waitForFunction`. Wait for `detached` to know that the slide out is over.
- Before a drag, wait until the drawer is at rest, as the swipe recipe does. Pause before the release, because the kit closes on a fast release at a short distance too (its JSDoc: faster than 0.5 px per ms).
- Opened with Enter, the Close button's tooltip shows. The first Escape closes the tooltip, and the next one closes the drawer.
- `picked` keeps the last member after a close, so that the panel doesn't go blank as it slides out. It is the example's design, not stale state.
- The behavior comes from the kit's `Drawer` over its `Dialog` (`node_modules/effect/src/ui/kit/Drawer.ts` and `Dialog.ts`, whose JSDoc documents it). The port is `src/Drawer.ts`. It sets `swipeDirection` from `side`, and `modal` and `disablePointerDismissal` from `hasScrim` and `purpose`. The page has no example with `hasScrim: false`, `purpose: "form"` or `side: "start"`, so those paths need a test page.
