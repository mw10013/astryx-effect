# MultiSelector

A button that opens a list of checkbox rows. Each pick toggles its row and leaves the list open, and the button shows the selection as a count, labels or badges. With search, a field at the top of the list filters it and can create an option.

## Sub-features

- `ms-toggle`: Enter toggles the highlighted row, picks or removes it, and leaves the list open. Space does too without search. With search, Space types, also first in an empty search.
- `ms-search`: typing filters the list. A query that no label equals adds a `Create "…"` row first, highlighted, and Enter creates it. With create, a query that is an option's `value`, letter case included, lists that option, whatever its label, and no create row.
- `ms-sections`: without search, the arrow keys, Home, End and typed letters move focus between options, across sections and onto disabled rows.
- `ms-display`: the button shows a count, or up to three labels or badges and then `+N`.
- `ms-open`: Enter, Space, ArrowDown and a click open the list. With search, Enter with no row highlighted leaves it open, and never submits a form around it.
- `ms-clear`: the clear button, one Tab after the trigger, empties the selection and moves focus to the trigger. Without search, Delete and Backspace on the closed trigger empty it too.
- `ms-close`: Escape closes the list and returns focus to the trigger, and so does Shift+Tab, even when the clear button is between the two. A press outside closes it too, and in a dialog it closes the list alone. All keep the picks.
- `ms-read-only`: a read-only selector never opens its list, so in a dialog the first Escape closes the dialog.

## How to get to it (user POV)

- `${URL}components/multi-selector`, example "Categories" (`combobox "Categories"`, starts with the badges Knitwear and Denim). It has search, create, select-all and clear. Source: `site/showcase/multi-selector/examples/MultiSelectorTags.ts`. Options: Outerwear, Knitwear, Denim, Shirts, Accessories, Footwear (whose value is `shoes`), and Archive, which is disabled.
- Example "Sections" (`combobox "Fabrics"`, no search, with clear, starts empty with the text `Any fabric`). Source: `MultiSelectorSections.ts`. Natural holds Wool, Cotton and Linen. Synthetic holds Nylon and Polyester, which is disabled.
- Example "Count, labels and badges" (`combobox "Colors as count"`, `"Colors as labels"` and `"Colors as badges"`, which share one selection). Source: `MultiSelectorDisplays.ts`.
- Example "Variants" (`combobox "Sizes, input"`, `"Sizes, secondary"`, `"Sizes, ghost"` and `"Sizes, disabled"`). Source: `MultiSelectorVariants.ts`.
- Browser test: `test/multi-selector.test.ts`, page `test/multi-selector-client/index.html`. It writes `tags=<values>` to an `<output>`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/multi-selector"`. Each recipe reloads the page itself, because the picks stay until a reload. After a reload "Categories" shows Knitwear and Denim.

**Toggle by keyboard, then Escape (`ms-toggle`, `ms-close`).** Returns `[["Knitwear"],["Knitwear","Outerwear"],true,true,["Knitwear","Outerwear"]]`: the badges after Enter removed Denim, the badges after Enter added Outerwear, the list still open, focus back on the trigger after Escape, and the picks kept.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  const list = page.getByRole("listbox");
  const highlighted = (label) => page.waitForFunction((label) =>
    document.getElementById(document.activeElement?.getAttribute("aria-activedescendant") ?? "")?.textContent === label, label);
  const badges = () => trigger.locator(".astryx-badge").allTextContents();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await highlighted("Knitwear");
  await page.keyboard.press("ArrowDown");
  await highlighted("Denim");
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Denim", exact: true, selected: false }).waitFor();
  const removed = await badges();
  await page.keyboard.press("ArrowDown");
  await highlighted("Outerwear");
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Outerwear", exact: true, selected: true }).waitFor();
  const added = await badges();
  const open = await list.isVisible();
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "combobox");
  return [removed, added, open, await trigger.evaluate((el) => el === document.activeElement), await badges()];
}'
```

**Space in the search (`ms-toggle`).** Returns `[" ",["Knitwear","Denim"]]`: the search's text after Space, and the badges, unchanged. Before `keepInputKeys` in `src/listField.ts`, the Space removed Knitwear.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  await trigger.click();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Search options");
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  return [
    await page.getByRole("combobox", { name: "Search options" }).inputValue(),
    await trigger.locator(".astryx-badge").allTextContents(),
  ];
}'
```

**Search, pick, create (`ms-search`).** Returns `[["Create \"foot\"","Select all","Footwear"],["Knitwear","Denim","Footwear"],"Knitwear\nDenim\nFootwear\n+1",""]`. The create row comes first, so two ArrowDowns reach Footwear. The pick clears the query. Creating Linen selects it (the `+1`) and clears the query again.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  const search = page.getByRole("combobox", { name: "Search options", exact: true });
  const options = page.getByRole("option");
  const highlighted = (label) => page.waitForFunction((label) =>
    document.getElementById(document.activeElement?.getAttribute("aria-activedescendant") ?? "")?.textContent === label, label);
  await trigger.click();
  await highlighted("Knitwear");
  await page.keyboard.type("foot");
  await highlighted(`Create "foot"`);
  const filtered = await options.allTextContents();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await highlighted("Footwear");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.value === "");
  const picked = await trigger.locator(".astryx-badge").allTextContents();
  await page.keyboard.type("Linen");
  await highlighted(`Create "Linen"`);
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Linen", exact: true, selected: true }).waitFor();
  return [filtered, picked, await trigger.innerText(), await search.inputValue()];
}'
```

**Type an option's value (`ms-search`).** Returns `[["Select all","Footwear"],["Knitwear","Denim","Footwear"]]`: the rows for "shoes", the value of Footwear, and the badges after picking it. A field that is gone after the pick means that two rows share a value.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  await trigger.click();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Search options");
  await page.keyboard.type("shoes");
  await page.getByRole("option", { name: "Outerwear", exact: true }).waitFor({ state: "hidden" });
  const rows = await page.getByRole("option").allTextContents();
  await page.getByRole("option").last().click();
  await page.waitForFunction(() => document.activeElement?.value === "");
  return [rows, await trigger.locator(".astryx-badge").allTextContents()];
}'
```

**Arrows across sections (`ms-sections`).** Returns `["Any fabric",true,true,"Nylon, Linen",["Linen","Wool","Cotton","Nylon","Polyester"]]`. ArrowDown goes from Linen to Nylon, over the divider, and onto the disabled Polyester, where Enter picks nothing. The button lists the picks in pick order. On reopening, Linen comes first in its section and has focus.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Fabrics", exact: true });
  const focused = (label) => page.waitForFunction((label) =>
    document.activeElement?.getAttribute("role") === "option" && document.activeElement.textContent === label, label);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await focused("Wool");
  for (const label of ["Cotton", "Linen", "Nylon", "Polyester"]) {
    await page.keyboard.press("ArrowDown");
    await focused(label);
  }
  await page.keyboard.press("Enter");
  const afterDisabled = await trigger.textContent();
  await page.keyboard.press("ArrowUp");
  await focused("Nylon");
  await page.keyboard.press("Space");
  await page.getByRole("option", { name: "Nylon", exact: true, selected: true }).waitFor();
  await page.keyboard.press("Home");
  await focused("Wool");
  await page.keyboard.press("l");
  await focused("Linen");
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Linen", exact: true, selected: true }).waitFor();
  const open = await page.getByRole("listbox").isVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "combobox");
  const back = await trigger.evaluate((el) => el === document.activeElement);
  await page.keyboard.press("Enter");
  await focused("Linen");
  return [afterDisabled, open, back, await trigger.textContent(), await page.getByRole("option").allTextContents()];
}'
```

**Count, labels and badges (`ms-display`).** Returns `[["4 selected","Red, Green, Blue, +1","Red\nGreen\nBlue\n+1"],["5 selected","Red, Green, Blue, +2","Red\nGreen\nBlue\n+2"],["3 selected","Blue, Yellow, Orange","Blue\nYellow\nOrange"]]`: at first, after picking Orange, and after removing Red and Green.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const read = () => Promise.all(["count", "labels", "badges"].map((d) =>
    page.getByRole("combobox", { name: `Colors as ${d}`, exact: true }).locator("span").first().innerText()));
  const before = await read();
  await page.getByRole("combobox", { name: "Colors as count", exact: true }).click();
  await page.getByRole("option", { name: "Orange", exact: true }).click();
  await page.getByRole("option", { name: "Orange", exact: true, selected: true }).waitFor();
  const five = await read();
  for (const name of ["Red", "Green"]) await page.getByRole("option", { name, exact: true }).click();
  await page.getByRole("option", { name: "Green", exact: true, selected: false }).waitFor();
  return [before, five, await read()];
}'
```

**Enter on an empty selector with search (`ms-open`).** Returns `["true","true","true"]`: `aria-expanded` with Enter down, after Enter up, and after a second Enter with no row highlighted.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  const settled = async () => {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return trigger.getAttribute("aria-expanded");
  };
  await page.getByRole("button", { name: "Clear all Categories", exact: true }).click();
  await trigger.focus();
  await page.keyboard.down("Enter");
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Search options");
  const down = await trigger.getAttribute("aria-expanded");
  await page.keyboard.up("Enter");
  const up = await settled();
  await page.keyboard.press("Enter");
  return [down, up, await settled()];
}'
```

**Clear by keyboard (`ms-clear`).** Returns `[["Knitwear","Denim"],true,"Select…",true]`: Backspace on a trigger with search removes nothing, Tab reaches the clear button, Enter empties the selection, and focus is on the trigger. A mouse press on the clear button moves focus there too.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  const clear = page.getByRole("button", { name: "Clear all Categories", exact: true });
  await trigger.focus();
  await page.keyboard.press("Backspace");
  const afterBackspace = await trigger.locator(".astryx-badge").allTextContents();
  await page.keyboard.press("Tab");
  const onClear = await clear.evaluate((el) => el === document.activeElement);
  await page.keyboard.press("Enter");
  await clear.waitFor({ state: "hidden" });
  return [afterBackspace, onClear, await trigger.textContent(), await trigger.evaluate((el) => el === document.activeElement)];
}'
```

**Clear with Delete, without search (`ms-clear`).** Returns `["Cotton","Any fabric",true]`: Delete with the list open changes nothing, Delete on the closed trigger empties the selection, and focus stays on the trigger. Backspace does the same.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Fabrics", exact: true });
  await trigger.click();
  await page.getByRole("option", { name: "Cotton", exact: true }).click();
  await page.getByRole("option", { name: "Cotton", exact: true, selected: true }).waitFor();
  await page.keyboard.press("Delete");
  const open = await trigger.textContent();
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "combobox");
  await page.keyboard.press("Delete");
  await page.getByRole("button", { name: "Clear all Fabrics", exact: true }).waitFor({ state: "hidden" });
  return [open, await trigger.textContent(), await trigger.evaluate((el) => el === document.activeElement)];
}'
```

**Shift+Tab from the search (`ms-close`).** Returns `[["false",true],["false",true]]`: the list closed and focus on the trigger, first with picks and a clear button, then with neither.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  const shiftTab = async () => {
    await trigger.click();
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Search options");
    await page.keyboard.press("Shift+Tab");
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return [await trigger.getAttribute("aria-expanded"), await trigger.evaluate((el) => el === document.activeElement)];
  };
  const picked = await shiftTab();
  await page.getByRole("button", { name: "Clear all Categories", exact: true }).click();
  return [picked, await shiftTab()];
}'
```

**Press outside (`ms-close`).** Returns `["false","Cotton"]`. The popup covers what is under it, so the press lands to the right of the list.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Fabrics", exact: true });
  const list = page.getByRole("listbox");
  await trigger.click();
  await page.getByRole("option", { name: "Cotton", exact: true }).click();
  await page.getByRole("option", { name: "Cotton", exact: true, selected: true }).waitFor();
  const box = await list.boundingBox();
  await page.mouse.click(box.x + box.width + 60, box.y + 20);
  await list.waitFor({ state: "hidden" });
  return [await trigger.getAttribute("aria-expanded"), await trigger.textContent()];
}'
```

- **Read the keys.** After the toggle recipe, `list_entries` with `"filter":"messages"` shows, on the instance whose path ends `MultiSelectorTags[]/AstryxMultiSelector[]/Combobox[]`, `ClickedTrigger` for the opening Enter, `ShowedPopup`, then one `PressedInputKey` per key. On the port's instance (path ending `AstryxMultiSelector[]`) it shows `RequestedOpenMultiSelector`, `HighlightedMultiSelector`, one `PickedMultiSelector` per toggle and `RequestedCloseMultiSelector`. Each pick is followed by `PickedCategories` on `MultiSelectorTags[]`. `get_entry` on the last Enter shows `"key": "Enter"` and the source `keydown`.
- **Without search** the kit's instance ends `AstryxMultiSelector[]/Select[]`, and its keys are `PressedPopupKey`. Enter picks on that row. Space picks on the `ReleasedSpace` row after it, at keyup.
- **End state.** After the toggle recipe, `get_state` on `AstryxMultiSelector[]` returns the Model `{"open": false, "query": "", "first": ["knitwear", "denim"], "isKeyHighlight": false}`. `first` is what was selected when the list opened. The selection is the app's: `MultiSelectorTags[]` holds `{"categories": ["knitwear", "outerwear"], "created": []}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/multi-selector.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/multi-selector.test.ts` (9 tests: badges with select-all and clear, select-all over a search, create, a query that is an option's value, Enter on an empty selector with search, Enter in a form, Shift+Tab, focus after a clear, and Delete and Backspace). Its page has the selectors in a form, and `combobox "Dialog tags"` in a form in a dialog.
- **Look.** `vp run parity --only MultiSelector`: 48 cases. `multiselector-open-search`, `multiselector-open-select-all` and `multiselector-open-select-all-checked` differ as expected, because the kit highlights the first selected option on opening.

## Gotchas

- The kit asks to close with reason `"none"` on an Enter keyup in the search field with no row highlighted, which includes the keyup of the Enter that opened the list. The port refuses that request, so a `ReleasedInputKey` on `Combobox[]` with no `RequestedCloseMultiSelector` after it is correct.
- The badges are not removable on their own. With search, Backspace and Delete on the trigger, and Backspace in an empty search field, remove nothing. Without search, and with a clear button, Backspace and Delete on the closed trigger remove every pick. The kit's Backspace needs drawn chips, and the port draws badges. To remove one pick by keyboard, toggle its row.
- Escape on a closed trigger does nothing. It doesn't clear the picks, unlike Typeahead.
- With search, focus stays in `combobox "Search options"` and the highlight is `aria-activedescendant`. Without search, focus is on the option itself. Opening highlights or focuses the first selected row, or without search and with no picks, the first row.
- Escape drops the query, so the list reopens unfiltered.
- The list puts the values selected at opening first, within each section, and doesn't reorder while it is open. Don't count ArrowDowns from the option order in the source.
- Each Enter in the search field logs `PressedMultiSelectorEnter` with `"changed": false` on the port's instance. It only keeps the browser from submitting a form. The pick, if any, is the kit's `PressedInputKey`.
- The behavior comes from the kit's `Combobox` with search and `Select` without (`node_modules/effect/src/ui/kit/Combobox.ts` and `Select.ts`, whose JSDoc documents it). The port is `src/MultiSelector.ts`. A bug in one kit part doesn't show in the other, so check both "Categories" and "Fabrics".
