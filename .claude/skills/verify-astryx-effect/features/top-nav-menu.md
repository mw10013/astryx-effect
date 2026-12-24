# TopNavMenu

A top nav item that opens a menu of rich rows. Hovering, pressing or keying the trigger opens it, the arrow keys move between rows, and Enter or a click picks one. A row with `href` is a link; a row without one runs an action.

## Sub-features

- `tnm-key-open`: Enter, Space and ArrowDown open the menu on its first row, and ArrowUp opens it on the last. Escape closes it and gives focus back to the trigger.
- `tnm-arrows`: ArrowDown and ArrowUp move focus between rows and wrap, Home and End go to the ends, and a letter goes to the row that starts with it. Tab closes the menu.
- `tnm-click`: a click opens the menu with focus on the `menu` itself, a second click closes it, and a click outside closes it. While it is open by click or key, the page does not scroll.
- `tnm-hover`: resting on the trigger opens the menu without taking focus. Crossing to the rows keeps it open, and leaving closes it. A press right after the hover open pins it.
- `tnm-pick`: picking the action row reports it, picking a link row follows its `href`, and both close the menu and give focus back to the trigger.

## How to get to it (user POV)

- `${URL}components/top-nav-menu`, example "Products menu" (`button "Products"`, beside a `Home` link). Source: `site/showcase/top-nav-menu/examples/TopNavMenuProducts.ts`. Rows: Analytics (`#analytics`), Messaging (`#messaging`), Security audit (an action, whose second line goes from `Runs an action` to `Ran Security audit`).
- Browser test: `test/top-nav-menu.test.ts`, page `test/top-nav-menu-client/index.html`. It writes `picked=<title> under=<count>` to an `<output>`, where `under` counts clicks on a button below the closed menu.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/top-nav-menu"`. Each recipe reloads the page itself and moves the pointer to a corner, because a pointer left over the menu changes a keyboard open (see Gotchas).

**Open by key, close by Escape.** Returns `["Enter: Analytics","Space: Analytics","ArrowDown: Analytics","ArrowUp: Security audit"]`.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  await page.mouse.move(5, 5);
  const trigger = page.getByRole("button", { name: "Products", exact: true });
  const menu = page.getByRole("menu", { name: "Products", exact: true });
  const focus = (text) => page.waitForFunction((t) => document.activeElement?.textContent.startsWith(t), text);
  const opened = [];
  for (const [key, first] of [
    ["Enter", "Analytics"],
    ["Space", "Analytics"],
    ["ArrowDown", "Analytics"],
    ["ArrowUp", "Security audit"],
  ]) {
    await trigger.focus();
    await page.keyboard.press(key);
    await focus(first);
    opened.push(`${key}: ${first}`);
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    await focus("Products");
  }
  return opened;
}'
```

**Move between rows, leave by Tab.** Returns `["Messaging","Security audit","Analytics","Security audit","Analytics","Security audit","Messaging","false"]`.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  await page.mouse.move(5, 5);
  const trigger = page.getByRole("button", { name: "Products", exact: true });
  const menu = page.getByRole("menu", { name: "Products", exact: true });
  const focus = (text) => page.waitForFunction((t) => document.activeElement?.textContent.startsWith(t), text);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await focus("Analytics");
  const moves = [];
  for (const [key, row] of [
    ["ArrowDown", "Messaging"],
    ["ArrowDown", "Security audit"],
    ["ArrowDown", "Analytics"],
    ["ArrowUp", "Security audit"],
    ["Home", "Analytics"],
    ["End", "Security audit"],
    ["m", "Messaging"],
  ]) {
    await page.keyboard.press(key);
    await focus(row);
    moves.push(row);
  }
  await page.keyboard.press("Tab");
  await menu.waitFor({ state: "hidden" });
  return [...moves, await trigger.getAttribute("aria-expanded")];
}'
```

**Click to open, click to close, click outside.** Returns `["true","false","false",true]`: `aria-expanded` after each step, then whether the trigger has focus after the outside click.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  await page.mouse.move(5, 5);
  const trigger = page.getByRole("button", { name: "Products", exact: true });
  const menu = page.getByRole("menu", { name: "Products", exact: true });
  const focus = (text) => page.waitForFunction((t) => document.activeElement?.textContent.startsWith(t), text);
  const onMenu = () =>
    page.waitForFunction(
      () => document.activeElement?.getAttribute("role") === "menu",
    );
  await trigger.click();
  await onMenu();
  const got = [await trigger.getAttribute("aria-expanded")];
  await trigger.click();
  await menu.waitFor({ state: "hidden" });
  await focus("Products");
  got.push(await trigger.getAttribute("aria-expanded"));
  await trigger.click();
  await onMenu();
  await page.waitForTimeout(300); // the kit blocks outside presses a few frames after the open
  await page
    .getByRole("heading", { name: "TopNavMenu", level: 1, exact: true, includeHidden: true })
    .click({ force: true });
  await menu.waitFor({ state: "hidden" });
  await focus("Products");
  got.push(
    await trigger.getAttribute("aria-expanded"),
    await trigger.evaluate((el) => el === document.activeElement),
  );
  return got;
}'
```

**Hover.** Returns `[true,true,true]`: focus stayed on `body` after the hover open, the menu stayed open with the pointer on a row, and a press just after a hover open kept it open once the pointer left. The two sleeps outlast the 200 ms close delay, to prove that nothing closes.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  await page.mouse.move(5, 5);
  const trigger = page.getByRole("button", { name: "Products", exact: true });
  const menu = page.getByRole("menu", { name: "Products", exact: true });
  const focus = (text) => page.waitForFunction((t) => document.activeElement?.textContent.startsWith(t), text);
  await trigger.hover();
  await menu.waitFor();
  const got = [
    await page.evaluate(() => document.activeElement === document.body),
  ];
  await page.getByRole("menuitem", { name: /^Messaging/ }).hover();
  await focus("Messaging");
  await page.waitForTimeout(500);
  got.push(await menu.isVisible());
  await page.mouse.move(5, 5);
  await menu.waitFor({ state: "hidden" });
  await focus("Products");
  await trigger.hover();
  await menu.waitFor();
  await trigger.click();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(700);
  got.push(await menu.isVisible());
  return got;
}'
```

**Pick the action, then follow a link by Enter and by click.** Returns `["Ran Security audit","","#analytics","#messaging"]`: the action row's new second line, the URL hash after the action, then the hash after each link.

```sh
$B --raw run-code 'async (page) => {
  await page.goto(page.url().split("#")[0]);
  await page.reload();
  await page.mouse.move(5, 5);
  const trigger = page.getByRole("button", { name: "Products", exact: true });
  const menu = page.getByRole("menu", { name: "Products", exact: true });
  const focus = (text) => page.waitForFunction((t) => document.activeElement?.textContent.startsWith(t), text);
  const hash = () => new URL(page.url()).hash;
  const got = [];
  await trigger.focus();
  await page.keyboard.press("ArrowUp");
  await focus("Security audit");
  await page.keyboard.press("Enter");
  await menu.waitFor({ state: "hidden" });
  await focus("Products");
  got.push(
    await page.getByText("Ran Security audit", { exact: true }).textContent(),
    hash(),
  );
  await page.keyboard.press("Enter");
  await focus("Analytics");
  await page.keyboard.press("Enter");
  await menu.waitFor({ state: "hidden" });
  await focus("Products");
  await page.waitForFunction(() => location.hash === "#analytics");
  got.push(hash());
  await trigger.click();
  await page.getByRole("menuitem", { name: /^Messaging/ }).click();
  await menu.waitFor({ state: "hidden" });
  await focus("Products");
  await page.waitForFunction(() => location.hash === "#messaging");
  got.push(hash());
  return got;
}'
```

- **Read the messages.** `list_entries` with `"filter":"messages","limit":80`, after the pick recipe. The kit's instance has the path ending `TopNavMenuProducts[]/AstryxTopNavMenu[]/Menu[]`, the port's ends `AstryxTopNavMenu[]`, and the example's ends `TopNavMenuProducts[]`.
  - Opening: `PressedTriggerKey` (an arrow key) or `PressedTrigger` (a press, Enter or Space) on `Menu[]`, then `RequestedOpenTopNavMenu` on the port, then `ShowedPopup` on `Menu[]`. A hover open starts from `CompletedWaitBeforeHoverOpen` instead.
  - Picking the action row by Enter: `PressedKey` on `Menu[]`, whose `get_entry` shows the source `keydown` and `{"key":"Enter","action":{"value":"Security audit","kind":"item","closeOnClick":true}}`. It causes `PickedTopNavMenu` on the port, `Picked` on the example, and `RequestedCloseTopNavMenu` on the port.
  - Picking a link, by Enter or by click, or clicking any row: `ClickedItem` on `Menu[]`, with the same three rows after it. A followed link also logs `ChangedRoute` on `/App`.
- **End state.** After the pick recipe, `get_state` returns the Model `{"open": false}` on the port's instance and `{"picked": "Messaging"}` on the example's. The port emits `Picked` for link rows too. On `Menu[]`, `active` is the highlighted row's title while the menu is open, and `closeReason` is `"item-press"` after a pick.
- **Proof.** `$B screenshot --filename .verify/$RUN/top-nav-menu.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/top-nav-menu.test.ts`: 1 test. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only TopNavMenu`: 7 cases, all matching, with no expected differences.

## Gotchas

- **Observed, looks like a bug: a still pointer takes the highlight from a keyboard open.** Close the menu, leave the pointer where a row will appear, and open with Enter. Focus lands on Analytics, then moves to the row under the pointer within a few frames, though the pointer never moved. With the pointer over Security audit, focus rests on Security audit, and ArrowDown then wraps to Analytics. `list_entries` shows `LeftItem` (source `pointerleave`), which sets `active` to `null`, then `EnteredItem` (source `pointerenter`) with the row under the pointer. An Enter between the two is dropped: its `PressedKey` has `"action": null` and `changed` is `false`, and the menu stays open. A mouse pick leaves the pointer in exactly that place, so a recipe that picks a row by mouse and then opens by key is unstable. Run `page.mouse.move(5, 5)` first, or do the keyboard steps first, as the pick recipe does.
- Arrow keys do nothing while the menu is open by hover and focus is on the trigger. `PressedTriggerKey` logs with `changed` `false`, because the kit's handler returns the Model unchanged while `open` (`node_modules/effect/src/ui/kit/Menu.ts`, `PressedTriggerKey` in `update`). Enter there closes the menu.
- Unlike Typeahead, the highlight is real focus on the `menuitem`. After a mouse open, focus is on the `menu`, and the first ArrowDown goes to Analytics.
- Hovering a row focuses it. A hover close gives focus to the trigger, even when focus was on `body` and the pointer never reached a row.
- A row's accessible name is its title and its description together, as in `menuitem "Analytics Track and analyze user behavior"`. Match rows with `/^Analytics/`, not `exact: true`.
- On the dev server, Tab from the trigger lands in the `Effect UI inspector` iframe, which production doesn't have. Assert that the menu closed, not where focus went.
- Opened by click or key, the menu is modal, the kit's default: an outside click only closes it, so a click on `Home` follows no link, and focus goes back to the trigger. Opened by hover, it is not modal, and the click also reaches `Home`.
- The behavior comes from the kit's `Menu` (`node_modules/effect/src/ui/kit/Menu.ts`, whose JSDoc documents it). The port is `src/TopNavMenu.ts`, which holds `open` and passes `openOnHover`, `delay` 150 and `closeDelay` 200. Read those in the `Menu[]` instance's `get_entry` before you blame the kit. Don't edit `node_modules`.
