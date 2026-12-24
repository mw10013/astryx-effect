# Drawer

A side panel that slides in over the page. In the example, each table row's Details button opens it on that member. It is modal: focus moves in and stays in, and Escape, the scrim, the close button or a touch swipe toward its edge ask it to close. Focus then goes back to the button that opened it.

## Sub-features

- `dr-open`: a row's Details button opens the drawer on that row, by click or Enter, and focus lands on the drawer itself.
- `dr-trap`: Tab and Shift+Tab stay in the drawer, and the page behind is `aria-hidden`.
- `dr-dismiss`: Escape, the Close button and a press on the scrim each close it, and focus returns to the row's button.
- `dr-switch`: another row's details open after a dismiss, or while the first drawer still slides out.
- `dr-swipe`: a touch swipe to the right past half the width closes it. A short, slow one slides it back.
- `dr-select`: a mouse drag across its text, either way, selects the text and never swipes.

## How to get to it (user POV)

- `${URL}components/drawer`, example "Row details": a table with a `button "Details"` in each row. The open drawer is `dialog "Details: <name>"`, 360px wide, on the right. Source: `site/showcase/drawer/examples/DrawerRowDetails.ts`. Rows: Ada Lovelace, Grace Hopper, Alan Turing.
- The three buttons share one name. Reach one through its row: `getByRole("row", { name: /Grace Hopper/ })`.
- Browser test: `test/drawer.test.ts`, page `test/drawer-client/index.html`. `button "Show details"` opens `dialog "Details"`, and an `<output>` holds `open=<value>`. `?side=start` puts the drawer on the left. It covers focus in, the resting place, Escape and focus back, and on both sides a mouse drag over text and a touch swipe. It has no case for the scrim, the trap or a switch.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/drawer"`. Each recipe reloads the page itself. No `dialog` shows.
- The viewport is the CLI's default, 1280x720.

- **Open, then close by keyboard.** Returns `["Details: Grace Hopper",true,"Details: Grace Hopper","Close",true]`: focus on the drawer after a click, focus back on the row after Escape, focus on the drawer after Enter opens it, on Close after a Tab, and back on the row after Enter on Close.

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
    await page.keyboard.press("Tab");
    const tabbed = await active();
    await page.keyboard.press("Enter");
    await drawer.waitFor({ state: "detached" });
    return [opened, back, byKeyboard, tabbed, await row.evaluate((el) => el === document.activeElement)];
  }'
  ```

- **Focus trap.** Returns `[["Close","Close","Close","Close"],0]`. Close is the drawer's only tab stop, so every Tab lands on it again. The last value says that no role query finds the row's button while the drawer is open.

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
    return [stops, await row.count()];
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
    const box = await page.getByRole("cell", { name: "Alan Turing", exact: true }).boundingBox();
    await row(/Ada Lovelace/).click();
    await drawer("Ada Lovelace").waitFor();
    await focusInside();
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

- **Switch during the slide out.** Returns `[1,true]`: one dialog shows, now Grace's, and Escape returns focus to Grace's button.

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
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "detached" });
    return [open, await row(/Grace Hopper/).evaluate((el) => el === document.activeElement)];
  }'
  ```

- **Touch swipe.** Returns `[1,true]`: a 60px swipe leaves the drawer open, a 240px swipe closes it, and focus returns to the row's button.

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
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: 500 }] });
    const swipe = async (dx) => {
      await touch("touchStart", 960);
      for (let step = 1; step <= 10; step++) await touch("touchMove", 960 + (dx * step) / 10);
      await page.waitForTimeout(500);
      await touch("touchEnd");
    };
    await row.click();
    await atRest();
    await swipe(60);
    await atRest();
    const kept = await drawer.count();
    await swipe(240);
    await drawer.waitFor({ state: "detached" });
    return [kept, await row.evaluate((el) => el === document.activeElement)];
  }'
  ```

- **Select text with the mouse.** Returns `[["grace@example.com",false,1],["grace@example.com",false,1]]`, for a drag to the right and one to the left: the text selected, whether the drawer swiped during the drag, and the drawers still open after the release. The drag to the right runs 220px, past half the drawer's width, where a swipe would close it.

  ```sh
  $B --raw run-code 'async (page) => {
    const drawer = page.getByRole("dialog", { name: "Details: Grace Hopper", exact: true });
    const drag = async (toRight) => {
      await page.reload();
      await page.mouse.move(5, 5);
      await page.getByRole("row", { name: /Grace Hopper/ }).getByRole("button", { name: "Details", exact: true }).click();
      await page.waitForFunction(() => {
        const el = document.querySelector("[role=dialog]");
        return el && !("startingStyle" in el.dataset) && el.getAnimations().length === 0 && el.getBoundingClientRect().right === innerWidth;
      });
      const mail = await drawer.getByText("grace@example.com", { exact: true }).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().toJSON();
      });
      const y = mail.y + mail.height / 2;
      const [from, to] = toRight ? [mail.left + 1, mail.left + 220] : [mail.right - 1, mail.left + 1];
      await page.mouse.move(from, y);
      await page.mouse.down();
      await page.mouse.move(to, y, { steps: 20 });
      const swiping = await drawer.evaluate((el) => el.hasAttribute("data-swiping"));
      await page.waitForTimeout(500);
      await page.mouse.up();
      await page.waitForTimeout(500);
      return [await page.evaluate(() => String(getSelection())), swiping, await drawer.count()];
    };
    return [await drag(true), await drag(false)];
  }'
  ```

- **Read the open.** `list_entries` with `"filter":"messages"` shows `PressedDetails` on the instance whose path ends `Example[drawer/row-details]/DrawerRowDetails[]`. Next come `ShowedPortal`, `RenderedFirstFrame` and `FinishedTransition` on `DrawerRowDetails[]/Drawer[]/Dialog[]`, and `Measured` and `SettledDialog` on `DrawerRowDetails[]/Drawer[]`.
- **Read the dismiss.** Escape logs `PressedEscape` on `DrawerRowDetails[]/Drawer[]/Dialog[]`, then `RequestedCloseDialog` on `DrawerRowDetails[]/Drawer[]` and `RequestedClose` on `DrawerRowDetails[]`, both with `causedBy` set to the seq of `PressedEscape`. `get_entry` on `PressedEscape` shows the event `{"_tag": "RequestedClose", "reason": "escape-key"}` and the source mount `TrackDialog`, not a `keydown`. A scrim press logs `PressedOutside` in its place. A swipe logs `StartedSwipe` and `ReleasedSwipe` on `DrawerRowDetails[]/Drawer[]`, and `RequestedClose` follows only the release that closes.
- **End state.** `get_state` on `DrawerRowDetails[]` returns `{"open": true, "picked": "grace"}` while open and `{"open": false, "picked": "grace"}` after Escape. The port has no instance of its own: `Drawer[]` and `Dialog[]` are the kit's. On `Drawer[]`, `get_state` shows the props that the port passed, `{"open": true, "swipeDirection": "right"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/drawer.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/drawer.test.ts test/dialog-opening.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only Drawer`: 12 cases, all matching.

## Gotchas

- The site's app shell has a `Drawer` for its nav, and the whole page is drawn inside it. Every path starts `/App/AstryxAppShell[]/Drawer[]/Dialog[]`. Take the instances after `DrawerRowDetails[]`. The shell's two also log `ChangedNested` when the example's drawer opens, closes or swipes. That is noise.
- At rest the drawer covers the Details buttons, at 1280, 1600 and 1920px wide alike. A mouse press at a button's place hits the drawer and does nothing, so press the scrim to the left of it, such as on a name cell. During the slide in the button's place is still scrim, so an early press there closes the drawer.
- While the drawer is open, the page behind is `aria-hidden`, so `getByRole` finds none of its rows or buttons. Measure what you need from the table before you open the drawer.
- Focus moves in shortly after the dialog appears, and goes back to the row shortly after the close starts, while the drawer still slides out. Wait for focus with `waitForFunction`. Wait for `detached` to know that the slide out is over.
- Only touch swipes this drawer. The port draws its content area as the kit's `content` part, which fills the drawer, and the kit starts no mouse or pen swipe there (`node_modules/effect/src/ui/kit/Drawer.ts`, "Swipes").
- Before a swipe, wait until the drawer is at rest, as the swipe recipe does. Pause before the release, because the kit closes on a fast release at a short distance too (its JSDoc: faster than 0.5 px per ms).
- One Escape closes the drawer, however it was opened, because focus opens on the drawer and not on Close (`drawContent` in `src/Dialog.ts`). Once a Tab or a hover shows Close's tooltip, the first Escape closes only the tooltip.
- `picked` keeps the last member after a close, so that the panel doesn't go blank as it slides out. It is the example's design, not stale state.
- The behavior comes from the kit's `Drawer` over its `Dialog` (`node_modules/effect/src/ui/kit/Drawer.ts` and `Dialog.ts`, whose JSDoc documents it). The port is `src/Drawer.ts`. It sets `swipeDirection` from `side`, and `modal` and `disablePointerDismissal` from `hasScrim` and `purpose`. The page has no example with `hasScrim: false`, `purpose: "form"` or `side: "start"`, so those paths need a test page.
