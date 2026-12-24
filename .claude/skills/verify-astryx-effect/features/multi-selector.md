# MultiSelector

A button that opens a list of checkbox rows. Each pick toggles its row and leaves the list open, and the button shows the selection as a count, labels or badges. With search, a field at the top of the list filters it. The app can offer to create an option that no label matches, and draws its own button to select all.

## Sub-features

- `ms-toggle`: Enter or Space toggles the highlighted row, picks or removes it, and leaves the list open.
- `ms-search`: typing filters the list, drops a section with nothing left, and passes the text to the app. A pick clears the text.
- `ms-create`: the example's app offers `Create "<text>"` while no label contains the text. Enter picks it, and it joins the list.
- `ms-select-all`: the example's app draws a "Select all" button that selects every option.
- `ms-sections`: without search, the arrow keys, Home, End and typed letters move focus between options, across sections and onto disabled rows.
- `ms-display`: the button shows a count, or up to three labels or badges and then `+N`.
- `ms-clear`: the clear button empties the selection. Without search it is one Tab after the trigger. With search it is the kit's, which only a pointer reaches.
- `ms-read-only`: a read-only selector opens its list, but nothing can be picked, and it draws no clear button.
- `ms-close`: Escape closes the list and returns focus to the trigger. A press outside closes it too. Both keep the picks.

## How to get to it (user POV)

- `${URL}components/multi-selector`, example "Categories" (`combobox "Categories"`, starts with the badges Knitwear and Denim). It has search and clear, and its app creates categories. Source: `site/showcase/multi-selector/examples/MultiSelectorTags.ts`. Options: Outerwear, Knitwear, Denim, Shirts, Accessories, Footwear, and Archive, which is disabled.
- Example "Select all" (`combobox "Ships to"`, no search, starts with Canada, with a clear button and the app's `button "Select all"`). Source: `MultiSelectorSelectAll.ts`.
- Example "Sections" (`combobox "Fabrics"`, no search, starts empty with the text `Any fabric`). Source: `MultiSelectorSections.ts`. Natural holds Wool, Cotton and Linen. Synthetic holds Nylon and Polyester, which is disabled.
- Example "Count, labels and badges" (`combobox "Colors as count"`, `"Colors as labels"` and `"Colors as badges"`, which share one selection). Source: `MultiSelectorDisplays.ts`.
- Example "Variants" (`combobox "Sizes, input"`, `"Sizes, secondary"`, `"Sizes, ghost"`, `"Sizes, read-only"` and `"Sizes, disabled"`). Source: `MultiSelectorVariants.ts`.
- Browser test: `test/multi-selector.test.ts`, page `test/multi-selector-client/index.html`. It has a selector with search and one without, each in a form with a `name` and each read-only. It writes `tags=` and `text=` to `<output>`s.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/multi-selector"`. Each recipe reloads the page itself, because the picks stay until a reload. After a reload "Categories" shows Knitwear and Denim.

**Toggle by keyboard, then Escape (`ms-toggle`, `ms-close`).** Returns `[["Knitwear"],["Knitwear","Outerwear"],true,true,["Knitwear","Outerwear"]]`: the badges after Enter removed Denim, the badges after Space added Outerwear, the list still open, focus back on the trigger after Escape, and the picks kept.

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
  await page.keyboard.press("ArrowUp");
  await highlighted("Knitwear");
  await page.keyboard.press("ArrowUp");
  await highlighted("Outerwear");
  await page.keyboard.press("Space");
  await page.getByRole("option", { name: "Outerwear", exact: true, selected: true }).waitFor();
  const added = await badges();
  const open = await list.isVisible();
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "combobox");
  return [removed, added, open, await trigger.evaluate((el) => el === document.activeElement), await badges()];
}'
```

**Search, pick, create (`ms-search`, `ms-create`).** Returns `[["Footwear"],["Knitwear","Denim","Footwear"],["Create \"Linen\""],"Knitwear\nDenim\nFootwear\n+1",""]`: the rows for "foot", the badges after the pick, the app's offer, the button after creating Linen (the `+1`), and the cleared text.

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
  await highlighted("Footwear");
  const filtered = await options.allTextContents();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.value === "");
  const picked = await trigger.locator(".astryx-badge").allTextContents();
  await page.keyboard.type("Linen");
  await highlighted(`Create "Linen"`);
  const offer = await options.allTextContents();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Linen", exact: true, selected: true }).waitFor();
  return [filtered, picked, offer, await trigger.innerText(), await search.inputValue()];
}'
```

**Select all (`ms-select-all`).** Returns `["1 selected","5 selected",5]`: the button before and after the press, and the selected rows.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Ships to", exact: true });
  const before = await trigger.innerText();
  await page.getByRole("button", { name: "Select all", exact: true }).click();
  await trigger.getByText("5 selected").waitFor();
  const after = await trigger.innerText();
  await trigger.click();
  await page.getByRole("listbox").waitFor();
  return [before, after, await page.getByRole("option", { selected: true }).count()];
}'
```

**Arrows across sections (`ms-sections`).** Returns `["Any fabric",true,true,"Nylon, Linen",["Wool","Cotton","Linen","Nylon","Polyester"]]`. ArrowDown goes from Linen to Nylon, over the divider, and onto the disabled Polyester, where Enter picks nothing. The button lists the picks in pick order. On reopening, Linen, the first selected row, has focus.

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

**Count, labels and badges (`ms-display`).** Returns `[["4 selected","Red, Green, Blue, +1","Red\nGreen\nBlue\n+1"],["5 selected","Red, Green, Blue, +2","Red\nGreen\nBlue\n+2"],["3 selected","Blue, Yellow, Orange","Blue\nYellow\nOrange"]]`: at first, after picking Orange, and after removing Red and Green. The open list is modal and hides the other fields from roles, so the recipe reads them with `includeHidden`.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const read = () => Promise.all(["count", "labels", "badges"].map((d) =>
    page.getByRole("combobox", { name: `Colors as ${d}`, exact: true, includeHidden: true }).locator("span").first().innerText()));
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

**Clear (`ms-clear`).** Returns `["Select…","combobox","Select…","BODY"]`. With search the press leaves focus on the trigger. Without it, focus goes to the page, as Gotchas says.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const seen = [];
  for (const name of ["Categories", "Ships to"]) {
    const trigger = page.getByRole("combobox", { name, exact: true });
    const clear = page.getByRole("button", { name: `Clear all ${name}`, exact: true });
    await trigger.focus();
    if (name === "Categories") await clear.click();
    else {
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
    }
    await clear.waitFor({ state: "hidden" });
    seen.push(
      await trigger.textContent(),
      await page.evaluate(() => document.activeElement?.getAttribute("role") ?? document.activeElement?.tagName),
    );
  }
  return seen;
}'
```

**Read-only (`ms-read-only`).** Returns `["true","1 selected",0]`: the list open, the selection after a press on L, and no clear button.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Sizes, read-only", exact: true });
  await trigger.click();
  await page.getByRole("option", { name: "L", exact: true }).click();
  await page.waitForTimeout(300);
  return [
    await trigger.getAttribute("aria-expanded"),
    await trigger.innerText(),
    await page.getByRole("button", { name: "Clear all Sizes, read-only", exact: true }).count(),
  ];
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

- **Read the keys.** After the toggle recipe, `list_entries` with `"filter":"messages"` shows, on the instance whose path ends `MultiSelectorTags[]/AstryxMultiSelector[]/Combobox[]`, `ClickedTrigger` for the opening Enter, `ShowedPopup`, then one `PressedInputKey` per key. On the port's instance (path ending `AstryxMultiSelector[]`) it shows `RequestedOpenMultiSelector`, one `PickedMultiSelector` per toggle and `RequestedCloseMultiSelector`. Each pick is followed by `PickedCategories` on `MultiSelectorTags[]`. `get_entry` on the Space shows `"key": " "` and the source `keydown`.
- **Without search** the kit's instance ends `AstryxMultiSelector[]/Select[]`, and its keys are `PressedPopupKey`. Enter picks on that row. Space picks on the `ReleasedSpace` row after it, at keyup.
- **End state.** After the toggle recipe, `get_state` on `AstryxMultiSelector[]` returns the Model `{"open": false, "inputValue": ""}`. The selection is the app's: `picked` in the Model of `MultiSelectorTags[]`.
- **Proof.** `$B screenshot --filename .verify/$RUN/multi-selector.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/multi-selector.test.ts` (3 tests: picks, focus and clear in a form; search; and read-only).
- **Look.** `vp run parity --only MultiSelector`: 46 cases. `multiselector-open-search` differs as expected, because the kit highlights the first selected option on opening.

## Gotchas

- **Observed bug (Effect 4.2.2): Enter does not open an empty selector that has search.** With nothing selected in "Categories", Enter on the trigger opens the list on keydown and closes it on keyup. Space, ArrowDown and a click open it and it stays open. "Fabrics", without search, stays open on Enter. The recipe below returns `["true","false","true"]`: `aria-expanded` with Enter down, after Enter up, and after ArrowDown. Inspect shows a `ReleasedInputKey` with `"key": "Enter"`, the source `keyup` and `"active": null` on `Combobox[]`, which causes `RequestedCloseMultiSelector`. Focus moved to the search field between the keydown and the keyup, and the kit closes on an Enter keyup with nothing highlighted (`ReleasedInputKey` in `node_modules/effect/src/ui/kit/internal/combobox.ts`). With a selection, the first selected row is highlighted, so it stays open.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const trigger = page.getByRole("combobox", { name: "Categories", exact: true });
  const search = page.getByRole("combobox", { name: "Search options", exact: true });
  const inSearch = () => page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Search options");
  await page.getByRole("button", { name: "Clear all Categories", exact: true }).click();
  await trigger.focus();
  await page.keyboard.down("Enter");
  await inSearch();
  const down = await trigger.getAttribute("aria-expanded");
  await page.keyboard.up("Enter");
  await search.waitFor({ state: "hidden" });
  const up = await trigger.getAttribute("aria-expanded");
  await page.keyboard.press("ArrowDown");
  await inSearch();
  return [down, up, await trigger.getAttribute("aria-expanded")];
}'
```

- **Observed bug: clearing without search drops focus to `body`.** The port's clear button unmounts once the selection is empty, and focus goes with it, by keyboard or by mouse. With search the button is the kit's `clear` part, which never takes focus, so focus stays where it was.
- The badges are not removable on their own. Backspace and Delete on the trigger, and Backspace in an empty search field, remove nothing. The kit's Backspace needs drawn chips, and the port draws badges. To remove one pick by keyboard, toggle its row.
- Escape on a closed trigger does nothing. It doesn't clear the picks, unlike Typeahead.
- With search, focus stays in `combobox "Search options"` and the highlight is `aria-activedescendant`. Without search, focus is on the option itself. Opening highlights or focuses the first selected row, or without search and with no picks, the first row.
- Escape drops the query, so the list reopens unfiltered.
- In a dialog, a press outside an open list closes only the list without search, where the kit's `modal` is true by default. With search it closes the dialog too, unless the app passes `modal: true`.
- The behavior comes from the kit's `Combobox` with search and `Select` without (`node_modules/effect/src/ui/kit/Combobox.ts` and `Select.ts`, whose JSDoc documents it). The port is `src/MultiSelector.ts`. A bug in one kit part doesn't show in the other, so check both "Categories" and "Fabrics".
