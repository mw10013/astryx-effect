# Typeahead

A search field. Typing filters the list, the arrow keys move the highlight, Enter picks, and Escape closes. The picked value shows as a token over the input.

## Sub-features

- `ta-filter`: typing opens the list, filtered with a contains match, and highlights the first item.
- `ta-arrows`: ArrowDown and ArrowUp move the highlight.
- `ta-enter`: Enter picks the highlighted item, closes the list and shows the token.
- `ta-enter-none`: Enter with no row highlighted leaves the list open and the text as typed.
- `ta-enter-form`: in a form, Enter submits only while the list is closed and no token shows. On a text of spaces only over a value, it clears the value, then submits. On a query shorter than `minQueryLength`, it does nothing. Enter on the token edits the value and opens the list, with no row highlighted; on a read-only field it submits.
- `ta-escape`: Escape closes an open list. On a closed field, it keeps the value, shows its token again, and closes a dialog around the field.
- `ta-space`: Space types, also first in an empty field with the list open. It never picks a row.
- `ta-read-only`: a read-only field never opens its list, by press, key or focus.
- `ta-press-outside`: in a dialog, a press outside closes the list alone. The next one closes the dialog.
- `ta-form-focus`: with a form `name` or `required`, the input keeps focus on a pick, an edit and Escape, as it does without them. It also keeps focus when a `startIcon`, the token or the clear button comes or goes, which `test/focus-siblings.test.ts` covers for every port.
- `ta-entries-on-focus`: with `hasEntriesOnFocus`, focusing an empty field opens the full list.

## How to get to it (user POV)

- `${URL}components/typeahead`, example "Pick" (`combobox "City"`, with the text `Picked: …` under it). Source: `site/showcase/typeahead/examples/TypeaheadPick.ts`. Items: New York, London, Paris, Tokyo, Sydney, San Francisco.
- The same page has `combobox "Search"` (entries on focus), the `Fruit (sm|md|lg)` sizes and `Reviewer` (states).
- Browser test: `test/typeahead.test.ts`, page `test/typeahead-client/index.html`. Items: New York, London, Paris, San Francisco. It writes `picked=<value>` to an `<output>`, with the item's value (`sfo`), not its label. Its entries-on-focus Enter case is `it.fails`, so a clean run reports `19 passed | 1 expected fail`. `?place=form` and `?place=dialog` add `combobox "Browsed city"` in a form, for Enter with no row highlighted and on the token. `?place=read-only` adds it read-only with Paris as its value, and `?place=short-query` adds it with Paris and a `minQueryLength` of 3. `?place=popover` adds it in an open popover without entries on focus, beside a page Escape shortcut counted in `shortcuts=`. `&fieldProp=name`, `&fieldProp=required` and `&fieldProp=startIconWhileEmpty` give that field a form `name`, make it required, or show an icon in it while it is empty. It counts the submits in `submits=`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/typeahead"` or `$B reload`. "Picked: nothing" shows.

- **Filter, then pick by keyboard.** Run the `run-code` from SKILL.md's "Drive the live site". It returns `["San Francisco","Picked: San Francisco"]`, since "a" leaves Paris and San Francisco, with Paris highlighted first.
- **Read the keys.** `list_entries` with `"filter":"messages"` shows, on the instance whose path ends `TypeaheadPick[]/AstryxTypeahead[]/Combobox[]`, `ChangedInput`, then `ShowedPopup`, then one `PressedInputKey` each for ArrowDown and Enter. Enter also logs `PressedTypeaheadEnter` on `AstryxTypeahead[]` while the list is open, with `"changed": false`: it only keeps the browser from submitting a form. Typed characters log only `ChangedInput`, and a key the kit doesn't handle logs no `PressedInputKey`. On the port's instance (path ending `AstryxTypeahead[]`) it shows `RequestedInputValueTypeahead`, `RequestedOpenTypeahead` and, after Enter, `PickedTypeahead`, followed by `PickedCity` on `TypeaheadPick[]`. `get_entry` on a `PressedInputKey` shows `"key": "ArrowDown"` and the source `keydown`.
- **End state.** `get_state` on the `AstryxTypeahead[]` instance returns `{"open": false, "inputValue": "San Francisco", "isEditing": false}`. `find_instances` with `[role=combobox]` maps the field to its instance.
- **Escape.** Reload, then click the field, type `lo` and press Escape. The `listbox` hides, the typed `lo` clears from the input, "Picked: nothing" stays, and a `PressedInputKey` with `"key": "Escape"` appears.
- **Escape keeps the value, and Space types.** Returns `["London","Picked: London"," ",true]`: the field and the picked text after a pick and Escape on the closed field, then the text and whether the list is open after ArrowDown and Space in the empty "Search". Neither key logs a `PressedInputKey`: `keepInputKeys` in `src/listField.ts` keeps them from the kit. The Escape logs `EndedTypeaheadEdit`, and the Space only `ChangedInput`.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "City", exact: true });
  await field.click();
  await field.pressSequentially("lon");
  await page.getByRole("option", { name: "London", exact: true }).waitFor();
  await page.keyboard.press("Enter");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const seen = [
    await field.inputValue(),
    await page.getByText(/^Picked:/).first().textContent(),
  ];
  const search = page.getByRole("combobox", { name: "Search", exact: true });
  await search.click();
  await page.getByRole("listbox").waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  return [
    ...seen,
    await search.inputValue(),
    await page.getByRole("listbox").isVisible(),
  ];
}'
```

- **Dialogs and forms.** `vp run behavior --only Typeahead` drives the field in both, read-only included.
- **Enter with nothing highlighted.** Returns `[["true",""],["true","zzz"]]`: whether the list is open and the field's text, after Enter on the list focus opened, and after Enter on a query with no match.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Search", exact: true });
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
  await page.keyboard.type("zzz");
  await page.getByText("No results found", { exact: true }).waitFor();
  await enter();
  return seen;
}'
```

- **Enter in a form.** Returns `["0","0","1","1","1","true"]`: how often the form was submitted after Enter on the list focus opened, on a query with no match, on the closed list, on a highlighted row, and on the token that pick left, then whether the last one opened the list. The examples hold no form, so the recipe adds one and points the input's `form` at it.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "Search", exact: true });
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
  await page.keyboard.type("zzz");
  await page.getByText("No results found", { exact: true }).waitFor();
  await enter();
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await enter();
  await page.keyboard.type("pass");
  await page
    .getByRole("option", { name: "Username", exact: true })
    .waitFor({ state: "detached" });
  await enter();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await enter();
  seen.push(await field.getAttribute("aria-expanded"));
  return seen;
}'
```

- **Focus in a named field.** No example has a `name`, so add `name: "city"` to the `props` in `TypeaheadPick.ts` while you drive, then take it out. Returns `["INPUT","London","INPUT","Londonx"]`: the focused element and the field's text after a pick by Enter, then after typing on. A field that loses focus returns `BODY`.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("combobox", { name: "City", exact: true });
  const seen = [];
  const press = async (keys) => {
    await keys();
    await page.waitForTimeout(300);
    seen.push(
      await page.evaluate(() => document.activeElement.tagName),
      await field.inputValue(),
    );
  };
  await field.click();
  await page.keyboard.type("lon");
  await page.getByRole("option", { name: "London", exact: true }).waitFor();
  await press(() => page.keyboard.press("Enter"));
  await press(() => page.keyboard.type("x"));
  return seen;
}'
```

- **Proof.** `$B screenshot --filename .verify/$RUN/typeahead.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/typeahead.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only typeahead`: 32 cases. `typeahead-entries-on-focus` and `typeahead-long` differ as expected.

## Gotchas

- Clearing the text, for example with `fill("")`, also clears the picked value. That is the kit's behavior, not a bug.
- The highlight is `aria-activedescendant` on the input, not focus. Focus stays in the input the whole time.
- A list opened by focus alone (entries on focus) starts with no highlight. Parity records this as an expected difference.
- The behavior comes from the kit's `Combobox` (`node_modules/effect/src/ui/kit/Combobox.ts`, whose JSDoc documents it). The port is `src/Typeahead.ts`. A key that dies in the `Combobox[]` instance can still be the port's bug: the port passes the kit props such as `autoHighlight`, `open` and `inputValue`, so read them in that instance's `get_entry` first. Fix the port. Don't edit `node_modules`.
- The page holds several comboboxes. Use the accessible name with `exact: true`, because `Search` alone also matches other fields.
