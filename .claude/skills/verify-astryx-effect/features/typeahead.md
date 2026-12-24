# Typeahead

A search field. Typing filters the list, the arrow keys move the highlight, Enter picks, and Escape closes. The picked value shows as a token over the input.

## Sub-features

- `ta-filter`: typing opens the list, filtered with a contains match, and highlights the first item.
- `ta-arrows`: ArrowDown and ArrowUp move the highlight.
- `ta-enter`: Enter picks the highlighted item, closes the list and shows the token.
- `ta-escape`: Escape closes an open list. On a closed field, it clears the value.
- `ta-entries-on-focus`: with `hasEntriesOnFocus`, focusing an empty field opens the full list.

## How to get to it (user POV)

- `${URL}components/typeahead`, example "Pick" (`combobox "City"`, with the text `Picked: …` under it). Source: `site/showcase/typeahead/examples/TypeaheadPick.ts`. Items: New York, London, Paris, Tokyo, Sydney, San Francisco.
- The same page has `combobox "Search"` (entries on focus), the `Fruit (sm|md|lg)` sizes and `Reviewer` (states).
- Browser test: `test/typeahead.test.ts`, page `test/typeahead-client/index.html`. Items: New York, London, Paris, San Francisco. It writes `picked=<value>` to an `<output>`, with the item's value (`sfo`), not its label. Its entries-on-focus Enter case is `it.fails`, so a clean run reports `2 passed | 1 expected fail`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/typeahead"` or `$B reload`. "Picked: nothing" shows.

- **Filter, then pick by keyboard.** Run the `run-code` from SKILL.md's "Drive the live site". It returns `["San Francisco","Picked: San Francisco"]`, since "a" leaves Paris and San Francisco, with Paris highlighted first.
- **Read the keys.** `list_entries` with `"filter":"messages"` shows, on the instance whose path ends `TypeaheadPick[]/AstryxTypeahead[]/Combobox[]`, `ChangedInput`, then `ShowedPopup`, then one `PressedInputKey` each for ArrowDown and Enter. Typed characters log only `ChangedInput`, and a key the kit doesn't handle logs no `PressedInputKey`. On the port's instance (path ending `AstryxTypeahead[]`) it shows `RequestedInputValueTypeahead`, `RequestedOpenTypeahead` and, after Enter, `PickedTypeahead`, followed by `PickedCity` on `TypeaheadPick[]`. `get_entry` on a `PressedInputKey` shows `"key": "ArrowDown"` and the source `keydown`.
- **End state.** `get_state` on the `AstryxTypeahead[]` instance returns `{"open": false, "inputValue": "San Francisco", "isEditing": false}`. `find_instances` with `[role=combobox]` maps the field to its instance.
- **Escape.** Reload, then click the field, type `lo` and press Escape. The `listbox` hides, the typed `lo` clears from the input, "Picked: nothing" stays, and a `PressedInputKey` with `"key": "Escape"` appears.
- **Proof.** `$B screenshot --filename .verify/$RUN/typeahead.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/typeahead.test.ts`. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only typeahead`: 32 cases. `typeahead-entries-on-focus` and `typeahead-long` differ as expected.

## Gotchas

- Clearing the text, for example with `fill("")`, also clears the picked value. That is the kit's behavior, not a bug.
- The highlight is `aria-activedescendant` on the input, not focus. Focus stays in the input the whole time.
- A list opened by focus alone (entries on focus) starts with no highlight. Parity records this as an expected difference.
- The behavior comes from the kit's `Combobox` (`node_modules/effect/src/ui/kit/Combobox.ts`, whose JSDoc documents it). The port is `src/Typeahead.ts`. A key that dies in the `Combobox[]` instance can still be the port's bug: the port passes the kit props such as `autoHighlight`, `open` and `inputValue`, so read them in that instance's `get_entry` first. Fix the port. Don't edit `node_modules`.
- The page holds several comboboxes. Use the accessible name with `exact: true`, because `Search` alone also matches other fields.
