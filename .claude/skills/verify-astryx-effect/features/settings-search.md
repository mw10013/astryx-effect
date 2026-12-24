# Settings search

The Settings template's header holds a search over its settings. Picking a result stores it as the search value, shown as a token.

## Sub-features

- `ss-filter`: typing filters the settings list.
- `ss-pick`: Enter picks the highlighted result and shows it in the field.

## How to get to it (user POV)

- `${URL}templates/settings/full`, `combobox "Search"` next to `heading "Settings"`. Source: `site/templates/settings/Settings.ts`, message `PickedSearchResult`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B goto "${URL}templates/settings/full"`.

- **Filter and pick.** Run:
  ```sh
  $B --raw run-code 'async (page) => { const box = page.getByRole("combobox", { name: "Search", exact: true }); await box.click(); await box.pressSequentially("pass"); await page.getByRole("listbox").waitFor(); const options = await page.getByRole("option").allTextContents(); await page.keyboard.press("Enter"); await page.getByRole("listbox").waitFor({ state: "hidden" }); return [options, await box.inputValue()]; }'
  ```
  It returns `[["Change password"],"Change password"]`.
- **Read it.** `list_entries` shows `PickedSearchResult` on the instance whose path ends `Settings[]`. `get_state` on that instance shows `searchValue` set to the item's value, `"5"` for Change password, not its label.
- **Proof.** `$B screenshot --filename .verify/$RUN/settings-search.png`, plus the `get_state` JSON.

## Gotchas

- The page stays where it is after a pick. Picking a result stores the value and nothing else, so don't expect a scroll or a focus move.
