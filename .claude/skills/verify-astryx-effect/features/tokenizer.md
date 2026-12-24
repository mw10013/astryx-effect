# Tokenizer

A searchable multi-select. A press, an arrow key or typing opens the list. Typing filters it, Enter adds the highlighted item as a token inside the field, and the tokens are removed by Backspace, by their own remove buttons, or all at once by "Clear all". The example's app offers to create a tag that no label matches, and refuses a sixth.

## Sub-features

- `tk-pick`: a press opens the list, with a check on the picked items. Typing filters it with a contains match and highlights the first row. Enter on a row adds it as the last token, or removes it if it was picked. A pick from typed text clears the text and closes the list. A pick from the full list leaves it open.
- `tk-create`: the app offers `Create "<text>"` while no label contains the text, and picking it adds the text as a tag and a token. The tag stays in the list after its token is removed.
- `tk-backspace`: Backspace in the empty input removes the last token. With text in the input, it only edits the text.
- `tk-chip-keys`: ArrowLeft from the start of the input focuses the last token. ArrowLeft and ArrowRight move between tokens and back to the input. Delete or Backspace removes the focused token.
- `tk-remove`: a token's "Remove <label>" button removes that token, "Clear all" removes every one and the text, and focus is in the input afterwards.
- `tk-escape`: Escape closes an open list and clears the text. On a closed field, it removes every token.
- `tk-limit`: the app refuses a sixth tag, and the field shows "Five tags at most. Remove one to add another." until the next pick or removal.
- `tk-read-only`: a read-only field opens its list, but nothing can be added or removed, and it draws no remove or clear button.

## How to get to it (user POV)

- `${URL}components/tokenizer`, example "Tag picker" (`combobox "Tags"`). Source: `site/showcase/tokenizer/examples/TokenizerTags.ts`. Items: Vintage, Handmade, Linen, Wool, Gift idea, On sale, New arrival. Vintage and Handmade start picked.
- The same page has `combobox "Authors"` (read-only) and `combobox "Approvers"` (disabled), each with two tokens.
- Browser test: `test/tokenizer.test.ts`, page `test/tokenizer-client/index.html`, with `combobox "Tags"` in a form with a `name`, and `combobox "Read-only tags"`. It writes `tags=` and `text=` to `<output>`s.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/tokenizer"`. Each recipe below reloads first, so it starts with the tokens Vintage and Handmade. Each one is a complete command.
- `[data-combobox-chip]` is the kit's token element, and its attribute holds the item's value. The tokens have no role, so this is the handle for them. The other two fields have tokens too, so take them within the first field, `.astryx-tokenizer`.

**Filter, then pick by keyboard.** Returns `[["Vintage","Handmade","Linen","On sale","New arrival"],["Vintage","Handmade","Linen"],""]`: the rows for "n", the tokens, and the cleared text.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  await field.click();
  await page.getByRole("listbox").waitFor();
  await field.pressSequentially("n");
  await page
    .getByRole("option", { name: "Wool", exact: true })
    .waitFor({ state: "detached" });
  const rows = await page.getByRole("option").allTextContents();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Remove Linen", exact: true })
    .waitFor();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  return [
    rows,
    await page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]").allTextContents(),
    await field.inputValue(),
  ];
}'
```

**Create.** Returns `[["Vintage","Handmade","silk"],"",["silk"]]`: the tokens, the cleared text, and the row for "SILK", which is the new tag and no second offer.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  await field.click();
  await field.pressSequentially("silk");
  await page
    .getByRole("option", { name: `Create "silk"`, exact: true })
    .waitFor();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Remove silk", exact: true })
    .waitFor();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  const text = await field.inputValue();
  await field.pressSequentially("SILK");
  await page.getByRole("option", { name: "silk", exact: true }).waitFor();
  return [
    await page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]").allTextContents(),
    text,
    await page.getByRole("option").allTextContents(),
  ];
}'
```

**Backspace.** Returns `[["Vintage","Handmade"],["Vintage"],[],true]`: the first Backspace deletes the typed "x", the next two remove a token each, and focus stays in the input.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const chips = page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]");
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
  const chips = page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]");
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
  const chips = page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]");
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

**Escape.** Returns `["",["Vintage","Handmade"],[]]`: the text and the tokens after Escape on the open list, and the tokens after a second Escape on the closed field.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  const chips = page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]");
  await field.click();
  await field.pressSequentially("li");
  await page.getByRole("option", { name: "Linen", exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  const kept = [await field.inputValue(), await chips.allTextContents()];
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Remove Handmade", exact: true })
    .waitFor({ state: "detached" });
  return [...kept, await chips.allTextContents()];
}'
```

**The limit.** Returns `["true",["Vintage","Handmade","Linen","Wool","Gift idea"]]`: the sixth pick marks the field invalid and adds nothing.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Tags", exact: true });
  await field.click();
  for (const name of ["Linen", "Wool", "Gift idea", "On sale"]) {
    await field.pressSequentially(name);
    await page.getByRole("option", { name, exact: true }).waitFor();
    await page.keyboard.press("Enter");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
  }
  await page.getByRole("alert").filter({ hasText: "Five tags at most" }).waitFor();
  return [
    await field.getAttribute("aria-invalid"),
    await page.locator(".astryx-tokenizer").first().locator("[data-combobox-chip]").allTextContents(),
  ];
}'
```

- **Read the keys.** `list_entries` with `"filter":"messages"` shows, for a pick, `ChangedInput` and one `PressedInputKey` per key on the instance whose path ends `TokenizerTags[]/Field[]/AstryxTokenizer[]/Combobox[]`. Enter's `PressedInputKey` causes `PickedTokenizer`, `RequestedInputValueTokenizer` and `RequestedCloseTokenizer` on `AstryxTokenizer[]`, and `PickedTags` on `TokenizerTags[]`. `get_entry` on it shows `"key": "Enter"`, the source `keydown`, and the event `Picked` with `"value": ["vintage","handmade","linen"]` and `"reason": "item-press"`. Backspace in the input is also a `PressedInputKey`, whose `Picked` has `"reason": "none"`.
- **Read the token keys.** ArrowLeft in the input is a `PressedInputKey` with the command `HtmlCommand.focus` on `ComboboxChip[handmade]`. Arrow moves from one token to another log no key message. Delete on a token, and a press on its remove button, log `RequestedChipRemoval` with the token's `value`, then `PickedTokenizer` and `PickedTags`.
- **End state.** `get_state` on `AstryxTokenizer[]` returns the Model `{"open": …, "inputValue": …}`. The tokens are not in it: they are its `value` prop, and `picked` in the Model of `TokenizerTags[]`.
- **Proof.** `$B screenshot --filename .verify/$RUN/tokenizer.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/tokenizer.test.ts`: 2 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only Tokenizer`: 26 cases, all matching, with no expected differences.

## Gotchas

- A `PickedTokenizer` row says `"changed": false`. That is normal: the port emits the new selection and holds none of it.
- The tokens keep the order they were picked in.
- The behavior comes from the kit's `Combobox` with `multiple` (`node_modules/effect/src/ui/kit/Combobox.ts`, whose JSDoc documents the keys). The port is `src/Tokenizer.ts`, which holds only `open` and the text. Creating and the limit are the example's own `update` and `items`. Don't edit `node_modules`.
- Astryx reaches each remove button with Shift+Tab. Here those buttons have `tabindex="-1"`, and the arrow keys reach the tokens instead (the kit's `Combobox` JSDoc).
