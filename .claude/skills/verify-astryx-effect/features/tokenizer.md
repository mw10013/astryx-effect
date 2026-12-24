# Tokenizer

A searchable multi-select. Typing filters the list, Enter adds the highlighted item as a token inside the field, and the tokens are removed by Backspace, by their own remove buttons, or all at once by "Clear all". A query that no label matches can be created as a new token.

## Sub-features

- `tk-pick`: focus opens the list without the picked items. Typing filters it with a contains match and highlights the first row. ArrowDown and ArrowUp move the highlight, and Enter adds the row as the last token, clears the query and closes the list. A pick with no query leaves the list open for the next one. Comma commits nothing.
- `tk-enter-none`: Enter with no row highlighted leaves the list open and the query as typed.
- `tk-enter-form`: in a form, Enter submits only while the list is closed. Enter on an open list never does, with or without a row highlighted.
- `tk-create`: with `hasCreate`, a `Create "<query>"` row follows the matches, and picking it adds the query as a token. A query that is already a token's label, in any case, gets no such row, so a duplicate can't be added. Nor does a query that is an item's `value`, letter case included: the last row is then that item, whatever its label, and a picked item's value adds no row.
- `tk-backspace`: Backspace in the empty input removes the last token. With text in the input, it only edits the text.
- `tk-chip-keys`: ArrowLeft from the start of the input focuses the last token. ArrowLeft and ArrowRight move between tokens and back to the input. Delete or Backspace removes the focused token.
- `tk-remove`: a token's "Remove <label>" button removes that token, "Clear all" removes every one, and focus is in the input afterwards.
- `tk-space`: Space types, also first in an empty field with the list open. It never picks a row.
- `tk-dismiss-max`: Escape closes the list, clears the query and keeps the tokens. In a dialog, the next Escape closes the dialog. So it goes for presses outside. At `maxEntries` the list stays shut.

## How to get to it (user POV)

- `${URL}components/tokenizer`, example "Tag picker" (`combobox "Tags"`, the only combobox on the page). Source: `site/showcase/tokenizer/examples/TokenizerTags.ts`. Items: Vintage, Handmade, Linen, Wool, Gift idea, On sale, New arrival. Vintage and Handmade start picked. It sets `hasCreate`, `hasClear`, `hasEntriesOnFocus` and `maxEntries: 5`.
- Browser test: `test/tokenizer.test.ts`, page `test/tokenizer-client/index.html`, with `combobox "Tags"` and `combobox "Two tags"` (`maxEntries` of 2). It writes `tags=`, `query=` and `capped=` to `<output>`s. It covers picking, Escape, Backspace, the remove button, the limit, and Enter with no row highlighted in a form and in a form in a dialog (`?place=form` and `?place=dialog`, `combobox "Browsed tags"`), whose submits it counts in `submits=`. `combobox "Own tags"` (`hasCreate`, writes `made=`) covers a query that is an item's `value`, in the same letter case and another, picked and not. In `?place=popover` it covers a page's Escape shortcut, counted in `shortcuts=`. It does not cover the token arrow keys or "Clear all".

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/tokenizer"`. Each recipe below reloads first, so it starts with the tokens Vintage and Handmade. Each one is a complete command.
- `[data-combobox-chip]` is the kit's token element, and its attribute holds the item's value. The tokens have no role, so this is the handle for them.

**Filter, then pick by keyboard.** Returns `[["Linen","On sale","New arrival","Create \"n\""],["Vintage","Handmade","On sale"],""]`: the rows for "n", the tokens, and the cleared query.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  await field.click();
  await page.getByRole("listbox").waitFor();
  await field.pressSequentially("n");
  await page
    .getByRole("option", { name: `Create "n"`, exact: true })
    .waitFor();
  const rows = await page.getByRole("option").allTextContents();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Remove On sale", exact: true })
    .waitFor();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  return [
    rows,
    await page.locator("[data-combobox-chip]").allTextContents(),
    await field.inputValue(),
  ];
}'
```

**Create, then try duplicates.** Returns `[["Vintage","Handmade","silk"],[],["Vintage","Handmade","silk"],"SILK",["Create \"a,b\""]]`: the tokens, no rows for "SILK", the same tokens after Enter, the query that Enter kept, and a comma kept as text.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const tokens = () => page.locator("[data-combobox-chip]").allTextContents();
  await field.click();
  await field.pressSequentially("silk");
  await page
    .getByRole("option", { name: `Create "silk"`, exact: true })
    .waitFor();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Remove silk", exact: true })
    .waitFor();
  const created = await tokens();
  await field.pressSequentially("SILK");
  await page.getByText("No results found", { exact: true }).waitFor();
  const rows = await page.getByRole("option").allTextContents();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  const after = await tokens();
  const query = await field.inputValue();
  await field.fill("a,b");
  await page
    .getByRole("option", { name: `Create "a,b"`, exact: true })
    .waitFor();
  return [
    created,
    rows,
    after,
    query,
    await page.getByRole("option").allTextContents(),
  ];
}'
```

**Enter with nothing highlighted.** Returns `[["true",""],["true","VINTAGE"]]`: whether the list is open and the field's text, after Enter on the list focus opened, and after Enter on a query with no match.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const seen = [];
  const enter = async () => {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    seen.push([
      await field.getAttribute("aria-expanded"),
      await field.inputValue(),
    ]);
  };
  await field.click();
  await page.getByRole("listbox").waitFor();
  await enter();
  await page.keyboard.type("VINTAGE");
  await page.getByText("No results found", { exact: true }).waitFor();
  await enter();
  return seen;
}'
```

**Enter in a form.** Returns `["0","0","1"]`: how often the form was submitted after Enter on the list focus opened, on a query with no match, and on the closed list. The examples hold no form, so the recipe adds one and points the input's `form` at it.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  await field.evaluate((el) => {
    const form = document.createElement("form");
    form.id = "probe";
    form.dataset.submits = "0";
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.dataset.submits = `${Number(form.dataset.submits) + 1}`;
    });
    document.body.append(form);
    el.setAttribute("form", "probe");
  });
  const seen = [];
  const enter = async () => {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    seen.push(await page.locator("#probe").getAttribute("data-submits"));
  };
  await field.click();
  await page.getByRole("listbox").waitFor();
  await enter();
  await page.keyboard.type("VINTAGE");
  await page.getByText("No results found", { exact: true }).waitFor();
  await enter();
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await enter();
  return seen;
}'
```

**Type an item's value, then create it in another case.** Returns `[["Gift idea"],["Gift idea","Create \"GIFT\""],["Vintage","Handmade","GIFT"],["Vintage","Handmade"],["Gift idea","GIFT"]]`: the rows for "gift", the value of Gift idea, then for "GIFT", which is a new value, the tokens after creating it and after Backspace, and the rows for "gift" again. A field that is gone after the Backspace means that two rows share a value.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const tokens = () => page.locator("[data-combobox-chip]").allTextContents();
  const rows = () => page.getByRole("option").allTextContents();
  await field.click();
  await field.pressSequentially("gift");
  await page.getByRole("option", { name: "Linen" }).waitFor({ state: "detached" });
  const seen = [await rows()];
  await field.fill("GIFT");
  const create = page.getByRole("option", {
    name: `Create "GIFT"`,
    exact: true,
  });
  await create.waitFor();
  seen.push(await rows());
  await create.click();
  const remove = page.getByRole("button", { name: "Remove GIFT", exact: true });
  await remove.waitFor();
  seen.push(await tokens());
  await page.keyboard.press("Backspace");
  await remove.waitFor({ state: "detached" });
  seen.push(await tokens());
  await field.fill("gift", { timeout: 3000 });
  await page.getByRole("option", { name: "GIFT", exact: true }).waitFor();
  return [...seen, await rows()];
}'
```

**Backspace.** Returns `[["Vintage","Handmade"],["Vintage"],[],true]`: the first Backspace deletes the typed "x", the next two remove a token each, and focus stays in the input.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const chips = page.locator("[data-combobox-chip]");
  const seen = [];
  await field.click();
  await field.pressSequentially("x");
  await page.keyboard.press("Backspace");
  await page.waitForFunction(() => document.activeElement?.value === "");
  seen.push(await chips.allTextContents());
  for (const name of ["Remove Handmade", "Remove Vintage"]) {
    await page.keyboard.press("Backspace");
    await page
      .getByRole("button", { name, exact: true })
      .waitFor({ state: "detached" });
    seen.push(await chips.allTextContents());
  }
  return [
    ...seen,
    await field.evaluate((el) => el === document.activeElement),
  ];
}'
```

**Move between tokens, then delete.** Returns `[["Handmade"],[]]`. Each `focusOn` waits until focus is on the named token's value, or on the input. Delete on Vintage moves focus to the next token, Handmade. Backspace on the only token left moves it to the input.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const chips = page.locator("[data-combobox-chip]");
  const focusOn = (at) =>
    page.waitForFunction(
      (at) => {
        const el = document.activeElement;
        return (
          (el?.getAttribute("data-combobox-chip") ??
            el?.getAttribute("role")) === at
        );
      },
      at,
      { timeout: 3000 },
    );
  await page.getByRole("combobox", { name: "Tags", exact: true }).click();
  for (const [key, at] of [
    ["ArrowLeft", "handmade"],
    ["ArrowLeft", "vintage"],
    ["ArrowRight", "handmade"],
    ["ArrowRight", "combobox"],
    ["ArrowLeft", "handmade"],
    ["ArrowLeft", "vintage"],
    ["ArrowLeft", "combobox"],
    ["ArrowLeft", "handmade"],
    ["ArrowLeft", "vintage"],
  ]) {
    await page.keyboard.press(key);
    await focusOn(at);
  }
  await page.keyboard.press("Delete");
  await page
    .getByRole("button", { name: "Remove Vintage", exact: true })
    .waitFor({ state: "detached" });
  await focusOn("handmade");
  const left = await chips.allTextContents();
  await page.keyboard.press("Backspace");
  await page
    .getByRole("button", { name: "Remove Handmade", exact: true })
    .waitFor({ state: "detached" });
  await focusOn("combobox");
  return [left, await chips.allTextContents()];
}'
```

**Remove by button, then clear.** Returns `[["Handmade"],[],0]`: the tokens after each press, and no "Clear all" button once the field is empty.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const chips = page.locator("[data-combobox-chip]");
  const focused = () =>
    page.waitForFunction(
      () => document.activeElement?.getAttribute("role") === "combobox",
    );
  const clear = page.getByRole("button", { name: "Clear all", exact: true });
  await page
    .getByRole("button", { name: "Remove Vintage", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove Vintage", exact: true })
    .waitFor({ state: "detached" });
  await focused();
  const left = await chips.allTextContents();
  await clear.click();
  await clear.waitFor({ state: "detached" });
  await focused();
  return [left, await chips.allTextContents(), await clear.count()];
}'
```

**Escape.** Returns `["",["Vintage","Handmade"],["Vintage"]]`: the query, the tokens after Escape, and the tokens after a second Escape on the closed field and one Backspace. If the second Escape cleared the tokens, the last list would be empty.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const chips = page.locator("[data-combobox-chip]");
  await field.click();
  await field.pressSequentially("li");
  await page.getByRole("option", { name: "Linen", exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  const kept = [await field.inputValue(), await chips.allTextContents()];
  await page.keyboard.press("Escape");
  await page.keyboard.press("Backspace");
  await page
    .getByRole("button", { name: "Remove Handmade", exact: true })
    .waitFor({ state: "detached" });
  return [...kept, await chips.allTextContents()];
}'
```

**The limit.** Returns `["sale",0,["Vintage","Handmade","Linen","Wool","Gift idea"]]`: at five tokens the field still takes text, but shows no row, and Enter adds nothing.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  await field.click();
  for (const name of ["Linen", "Wool", "Gift idea"]) {
    await field.pressSequentially(name);
    await page.getByRole("option", { name, exact: true }).waitFor();
    await page.keyboard.press("Enter");
    await page
      .getByRole("button", { name: `Remove ${name}`, exact: true })
      .waitFor();
  }
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await page.keyboard.type("sale");
  const query = await field.inputValue();
  const rows = await page.getByRole("option").count();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  return [
    query,
    rows,
    await page.locator("[data-combobox-chip]").allTextContents(),
  ];
}'
```

- **Read the keys.** `list_entries` with `"filter":"messages"` shows, for a pick, `ChangedInput` and one `PressedInputKey` per key on the instance whose path ends `TokenizerTags[]/AstryxTokenizer[]/Combobox[]`. Enter's `PressedInputKey` causes `PickedTokenizer`, `RequestedTokenizerQuery` and `RequestedCloseTokenizer` on `AstryxTokenizer[]`, and `PickedTags` on `TokenizerTags[]`. `get_entry` on it shows `"key": "Enter"`, the source `keydown`, and the event `Picked` with `"value": ["vintage","handmade","sale"]` and `"reason": "item-press"`. Backspace in the input is also a `PressedInputKey`, whose `Picked` has `"reason": "none"`.
- **Read the token keys.** ArrowLeft in the input is a `PressedInputKey` with the command `HtmlCommand.focus` on `ComboboxChip[handmade]`. Arrow moves from one token to another log no key message. Enter on an open list also logs `PressedTokenizerEnter` on `AstryxTokenizer[]`, with `"changed": false`: it only keeps the browser from submitting a form. Delete on a token, and a press on its remove button, log `RequestedChipRemoval` with the token's `value`, then `PickedTokenizer` and `PickedTags`.
- **End state.** `get_state` on `AstryxTokenizer[]` returns the Model `{"open": …, "query": …}`. The tokens are not in it: they are its `value` prop, and `tags` in the Model of `TokenizerTags[]`, beside `created`.
- **Proof.** `$B screenshot --filename .verify/$RUN/tokenizer.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/tokenizer.test.ts`: 13 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only Tokenizer`: 28 cases, all matching, with no expected differences.

## Gotchas

- Focus on a token also opens the list here, because `hasEntriesOnFocus` opens it on any `focusin` in the box. A remove or clear button pressed while focus is outside the field puts focus in the input, so the list opens then too. After Escape, with focus already in the input, the press leaves the list closed. Neither is a bug.
- A `PickedTokenizer` row says `"changed": false`. That is normal: the port emits the new selection and holds none of it.
- The tokens keep the order they were picked in, and a removed item goes back to its own place in the list (`rowsOf` in `src/Tokenizer.ts` filters `items` in order).
- The behavior comes from the kit's `Combobox` with `multiple` (`node_modules/effect/src/ui/kit/Combobox.ts`, whose JSDoc documents the keys). The port is `src/Tokenizer.ts`, which works out the rows, the create row and the limit. `keepInputKeys` in `src/listField.ts` takes two keys out of the kit's own handler: Escape on a closed list, which would clear the tokens, and Space in an empty field, which would pick a row. Fix the port. Don't edit `node_modules`.
- Astryx reaches each remove button with Shift+Tab. Here those buttons have `tabindex="-1"`, and the arrow keys reach the tokens instead (JSDoc of `src/Tokenizer.ts`).
