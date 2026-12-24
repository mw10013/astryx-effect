# ContextMenu

A menu over an area of the page. A right click or a long press opens it at the pointer, and the Menu key or Shift+F10 opens it from the keyboard. The arrow keys move through the rows, Enter or a click picks, and Escape, Tab or a press outside closes it.

## Sub-features

- `cm-pointer`: a right click opens the menu at the pointer, with no row highlighted. A touch held still does the same under the finger.
- `cm-keyboard-open`: Shift+F10 or the Menu key on the focused area opens the menu against the area, with the first enabled row highlighted.
- `cm-arrows`: ArrowDown and ArrowUp move the highlight and wrap, Home and End jump to the ends, and a letter moves to the next row that starts with it.
- `cm-pick`: Enter or a click picks the row, closes the menu and returns focus to the area. A disabled row takes the highlight but does nothing.
- `cm-radio`: picking a radio row checks it and leaves the menu open.
- `cm-dismiss`: Escape, Tab or a press outside closes the menu without a pick and returns focus to the area.

## How to get to it (user POV)

- `${URL}components/context-menu`, example "Actions": a card reading `model-001`, which opens `menu "Folder actions"`. The line under the name turns from `Right-click, or focus and press Shift+F10` into `Picked …`. Source: `site/showcase/context-menu/examples/ContextMenuActions.ts`. Rows: Rename, Duplicate, Archive (disabled), Move to Trash.
- The same page has "Small radio group": a card reading `Viewing as Icons. Right-click to change.`, which opens `menu "View options"`. Source: `site/showcase/context-menu/examples/ContextMenuRadio.ts`. Rows, in `group "View as"`: Icons, List, Columns.
- Browser test: `test/context-menu.test.ts`, page `test/context-menu-client/index.html`. It opens the menu with a long press on a phone-sized touch screen, then drags on it: a long menu scrolls and the page does not, and `menuMaxHeight` lifts the 300px cap. It covers no key and no pick.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/context-menu"`. Each recipe reloads the page itself. `Right-click, or focus and press Shift+F10` shows.

- **Open at the pointer.**

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.getByText("model-001", { exact: true });
    const menu = page.getByRole("menu", { name: "Folder actions", exact: true });
    await area.scrollIntoViewIfNeeded();
    const box = await area.boundingBox();
    const at = { x: Math.round(box.x + 20), y: Math.round(box.y + 8) };
    await page.mouse.click(at.x, at.y, { button: "right" });
    await page.waitForFunction(() => {
      const menu = document.activeElement?.closest("[role=menu]");
      return menu && menu.parentElement.getAnimations({ subtree: true }).length === 0;
    });
    const open = await menu.boundingBox();
    return {
      offset: [open.x - at.x, open.y - at.y],
      rows: await menu.getByRole("menuitem").allTextContents(),
      highlighted: await menu.locator("[data-highlighted]").count(),
    };
  }'
  ```

  It returns `{"offset":[2,-5],"rows":["Rename","Duplicate⌘D","Archive","Move to Trash"],"highlighted":0}`. The menu's corner sits 2px right of the pointer and 5px above it, and focus is on the `menu` itself.

- **Open, move and pick by keyboard.**

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.locator("[tabindex=\"0\"]", { has: page.getByText("model-001", { exact: true }) });
    const menu = page.getByRole("menu", { name: "Folder actions", exact: true });
    const press = async (key, row) => {
      await page.keyboard.press(key);
      await page.waitForFunction((text) => document.activeElement?.getAttribute("role") === "menuitem" && document.activeElement.textContent.startsWith(text), row);
      return `${key}: ${await page.locator(":focus").textContent()}`;
    };
    await area.focus();
    const seen = [];
    for (const [key, row] of [["Shift+F10", "Rename"], ["ArrowDown", "Duplicate"], ["ArrowDown", "Archive"], ["ArrowDown", "Move to Trash"], ["ArrowDown", "Rename"], ["ArrowUp", "Move to Trash"], ["Home", "Rename"], ["End", "Move to Trash"], ["d", "Duplicate"]])
      seen.push(await press(key, row));
    await page.keyboard.press("Enter");
    await menu.waitFor({ state: "hidden" });
    await page.getByText("Picked Duplicate", { exact: true }).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent.startsWith("model-001"));
    return [seen, await page.locator(":focus").textContent()];
  }'
  ```

  It returns `[["Shift+F10: Rename","ArrowDown: Duplicate⌘D","ArrowDown: Archive","ArrowDown: Move to Trash","ArrowDown: Rename","ArrowUp: Move to Trash","Home: Rename","End: Move to Trash","d: Duplicate⌘D"],"model-001Picked Duplicate"]`. The last value is the focused element, which is the area.

- **The Menu key.** Playwright calls it `ContextMenu`.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.locator("[tabindex=\"0\"]", { has: page.getByText("model-001", { exact: true }) });
    const menu = page.getByRole("menu", { name: "Folder actions", exact: true });
    await area.focus();
    await page.keyboard.press("ContextMenu");
    await page.waitForFunction(() => {
      const menu = document.activeElement?.closest("[role=menuitem]")?.closest("[role=menu]");
      return menu && menu.parentElement.getAnimations({ subtree: true }).length === 0;
    });
    const [a, m] = [await area.boundingBox(), await menu.boundingBox()];
    return [await page.locator(":focus").textContent(), [m.x - a.x, m.y - (a.y + a.height)]];
  }'
  ```

  It returns `["Rename",[0,0.03125]]`: the menu's corner is at the area's bottom left.

- **Pick with a click.** This presses the disabled row first.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.getByText("model-001", { exact: true });
    const menu = page.getByRole("menu", { name: "Folder actions", exact: true });
    await area.click({ button: "right" });
    await page.waitForFunction(() => {
      const menu = document.activeElement?.closest("[role=menu]");
      return menu && menu.parentElement.getAnimations({ subtree: true }).length === 0;
    });
    await menu.getByRole("menuitem", { name: "Archive", exact: true }).click({ force: true });
    await page.waitForFunction(() => document.activeElement?.textContent === "Archive");
    const afterDisabled = [await menu.isVisible(), await page.getByText(/^Picked /).count()];
    await menu.getByRole("menuitem", { name: "Move to Trash", exact: true }).click();
    await menu.waitFor({ state: "hidden" });
    await page.getByText("Picked Move to Trash", { exact: true }).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent.startsWith("model-001"));
    return [afterDisabled, await page.locator(":focus").textContent()];
  }'
  ```

  It returns `[[true,0],"model-001Picked Move to Trash"]`: the press on Archive left the menu open and picked nothing.

- **Enter on a disabled row.** Reload, focus the area, press Shift+F10, then `a`, which highlights Archive, then Enter. After 500 ms the menu is still open, `Archive` still has focus, and no `Picked …` text shows.
- **Radio rows.**

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.getByText(/^Viewing as /);
    const menu = page.getByRole("menu", { name: "View options", exact: true });
    const checked = () => menu.getByRole("group", { name: "View as", exact: true }).getByRole("menuitemradio", { checked: true }).allTextContents();
    const focused = (row) => page.waitForFunction((text) => document.activeElement?.textContent === text, row);
    await area.click({ button: "right" });
    await page.waitForFunction(() => {
      const menu = document.activeElement?.closest("[role=menu]");
      return menu && menu.parentElement.getAnimations({ subtree: true }).length === 0;
    });
    const seen = [await checked()];
    await page.keyboard.press("ArrowDown");
    await focused("Icons");
    await page.keyboard.press("ArrowDown");
    await focused("List");
    await page.keyboard.press("Enter");
    await page.getByText("Viewing as List. Right-click to change.", { exact: true }).waitFor();
    seen.push(await checked());
    await menu.getByRole("menuitemradio", { name: "Columns", exact: true }).click();
    await page.getByText("Viewing as Columns. Right-click to change.", { exact: true }).waitFor();
    seen.push(await checked());
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    return [seen, await area.textContent()];
  }'
  ```

  It returns `[[["Icons"],["List"],["Columns"]],"Viewing as Columns. Right-click to change."]`: Enter picks List, a click picks Columns, one open menu takes both picks, and Escape closes it. The keyboard pick comes first, because a click leaves the pointer resting on a row, and a still pointer takes the highlight back from the arrow keys (see Gotchas).

- **Dismiss.**

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const label = page.getByText("model-001", { exact: true });
    const menu = page.getByRole("menu", { name: "Folder actions", exact: true });
    const area = await page.locator("[tabindex=\"0\"]", { has: label }).boundingBox();
    const seen = [];
    for (const how of ["Escape", "Tab", "outside"]) {
      await label.click({ button: "right" });
      await page.waitForFunction(() => {
        const menu = document.activeElement?.closest("[role=menu]");
        return menu && menu.parentElement.getAnimations({ subtree: true }).length === 0;
      });
      if (how === "outside") await page.mouse.click(area.x + area.width + 60, area.y + 5);
      else await page.keyboard.press(how);
      await menu.waitFor({ state: "hidden" });
      await page.waitForFunction(() => document.activeElement?.textContent.startsWith("model-001"));
      seen.push(`${how}: ${await page.locator(":focus").textContent()}`);
    }
    return seen;
  }'
  ```

  It returns `["Escape: model-001Right-click, or focus and press Shift+F10","Tab: model-001Right-click, or focus and press Shift+F10","outside: model-001Right-click, or focus and press Shift+F10"]`. Each value is the focused element after the close.

- **Long press.** CDP sends the touch, so the page needs no touch emulation.

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.getByText("model-001", { exact: true });
    const menu = page.getByRole("menu", { name: "Folder actions", exact: true });
    await area.scrollIntoViewIfNeeded();
    const box = await area.boundingBox();
    const at = { x: Math.round(box.x + 20), y: Math.round(box.y + 8) };
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", at);
    await page.waitForFunction(() => {
      const menu = document.activeElement?.closest("[role=menu]");
      return menu && menu.parentElement.getAnimations({ subtree: true }).length === 0;
    });
    await page.waitForTimeout(250);
    await touch("touchEnd");
    await page.waitForTimeout(500);
    const open = await menu.boundingBox();
    return { offset: [open.x - at.x, open.y - at.y], open: await menu.isVisible() };
  }'
  ```

  It returns `{"offset":[2,5],"open":true}`. The menu stays open after the finger lifts. With a `touchMove` of 20px right after `touchStart`, no menu opens, and the log shows `CancelledLongPress`.

- **Read the keys.** After the keyboard recipe, `list_entries` with `"filter":"messages"` shows, on the instance whose path ends `ContextMenuActions[]/Menu[]`, `PressedContextKey`, then `ShowedPopup`, then one `PressedKey` per key. On `ContextMenuActions[]` it shows `RequestedOpen` caused by the `PressedContextKey`, then `Picked` and `RequestedClose`, both caused by the Enter's `PressedKey`. `get_entry` on that `PressedKey` shows the source `keydown`, `"key": "Enter"`, `"action": {"value": "duplicate", "kind": "item", "closeOnClick": true}`, and the events `Picked` and `RequestedClose` with `"reason": "item-press"`. A right click logs `PressedContextTrigger`, a held touch `TouchedContextTrigger`, and a press outside `PressedOutside`.
- **End state.** After the keyboard recipe, `get_state` on the `ContextMenuActions[]` instance returns `{"open": false, "picked": "duplicate"}`. On its `Menu[]`, the Model has `"mounted": false`, `"active": null` and `"closeReason": "item-press"`. While the menu is open, `active` holds the highlighted row's value.
- **Proof.** `$B screenshot --filename .verify/$RUN/context-menu.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/context-menu.test.ts`: 3 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only ContextMenu`: 5 cases. `context-menu-sm`, `context-menu-md`, `context-menu-lg` and `context-menu-menu-width` differ as expected, because the kit puts the corner at (2, -5) from the pointer and highlights no row. `context-menu-closed` matches.

## Gotchas

- **Observed, looks like a bug: a still pointer takes the highlight back from the arrow keys.** Click a row, leaving the pointer on it, then press ArrowDown and Enter. In 2 of 4 runs Enter picked nothing and focus went back to the row under the pointer, though the pointer never moved. Moving the pointer off the menu instead clears the highlight. TopNavMenu shows the same thing in the kit's `Menu` (see `top-nav-menu.md`). A recipe that mixes mouse and keys does the keys first.
- Observed bug: for the 165 ms of the opening animation, a press outside goes through to the page. The same press on the "Actions" example's `Code` tab only closes a settled menu, but switches the tab when the menu is still opening. A press then on empty page also leaves focus on `main`, not on the area. The kit's blocker is a fixed layer inside the positioner, and `src/ContextMenu.ts` puts `layerAnimations.below`, which animates `transform`, on that positioner. A transform makes the blocker as small as the menu until the animation ends. This recipe shows it, and returns `[["settled","false"],["opening","true"]]`, the tab's `aria-selected` after each press:

  ```sh
  $B --raw run-code 'async (page) => {
    await page.reload();
    await page.mouse.move(5, 5);
    const area = page.getByText("model-001", { exact: true });
    const tab = page.getByRole("tab", { name: "Code", exact: true }).first();
    const box = await tab.boundingBox();
    const at = [box.x + box.width / 2, box.y + box.height / 2];
    const seen = [];
    for (const settle of [true, false]) {
      await area.click({ button: "right" });
      await page.waitForFunction((settle) => {
        const menu = document.activeElement?.closest("[role=menu]");
        return menu && (!settle || menu.parentElement.getAnimations({ subtree: true }).length === 0);
      }, settle);
      await page.mouse.click(...at);
      await page.getByRole("menu", { name: "Folder actions", exact: true }).waitFor({ state: "hidden" });
      seen.push([settle ? "settled" : "opening", await tab.getAttribute("aria-selected")]);
    }
    return seen;
  }'
  ```

- So wait for the animation before you press with the mouse or measure the menu, as the recipes do with `getAnimations`. `menu.waitFor()` alone returns too early: the offset reads about `[6,-9]`, and a `click({ force: true })` on a row can land outside the menu and close it. Keys work at once, Escape included.
- Real focus moves to the highlighted row. There is no `aria-activedescendant`.
- A disabled row can hold the highlight. That is the kit's documented behavior, not a bug.
- The area is a `div` with `tabindex="0"` and no role or name. Reach it through its text. The recipes pass `run-code` a single-quoted string, so they hold no `'`.
- The port has no instance of its own in inspect. `src/ContextMenu.ts` is a function over the kit's `ContextMenu` (`node_modules/effect/src/ui/kit/ContextMenu.ts`), which draws a `Menu`, so the path ends `Menu[]`, and `Menu.ts` beside it has the behavior. The rows are `src/menuRows.ts`, shared with DropdownMenu.
- The example owns `open`. A menu that won't open or close can be the caller's bug: check that `RequestedOpen` or `RequestedClose` reached `ContextMenuActions[]` and changed `open`.
