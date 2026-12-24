# Table

Rows of data in columns. A sortable heading sorts the rows, a funnel in a heading filters by that column, and a checkbox column selects rows. The caller's Model holds the sort, the filters and the selection.

## Sub-features

- `tbl-sort`: a press on a heading's label or Sort button cycles ascending, descending, unsorted. Enter and Space on the button do the same.
- `tbl-multi-sort`: with `isMultiSortEnabled`, a Shift press adds a column to the sort, turns it, then drops it.
- `tbl-select`: row checkboxes and select-all, which is mixed while some rows are selected. Space toggles, Enter doesn't.
- `tbl-filter`: a text field above the table filters the rows as you type. No match shows the empty state.
- `tbl-column-filter`: a heading's funnel opens a popover with a draft. Apply filters, Reset clears that column, and Escape drops the draft.

## How to get to it (user POV)

- `${URL}components/table`. Sources are in `site/showcase/table/examples/`.
  - "Sortable columns" (`TableSort.ts`): Name, Role and Projects sort, Handle doesn't. It starts sorted by Name, ascending. Roles sort by rank: Owner, Admin, Member, Viewer. This table has no name, so find it by its Handle heading.
  - "Column filters" (`TableColumnFilters.ts`): `table "Service jobs"`, 5 jobs, starts with Status on Scheduled, so 2 rows show. The funnels are `button "Filter Summary"`, `"Filter Status"`, `"Filter Technician"` and `"Filter Visits"`. Each opens a `dialog` of the same name.
  - "Row selection" (`TableSelection.ts`): `table "Invoices"`, starts with INV-1041 selected. The paid INV-1040 has a disabled checkbox and the void INV-1038 has none.
  - "Truncation and an empty state" (`TableFilter.ts`): `textbox "Filter lines"` over `table "Invoice lines"`, 4 rows.
  - "Custom cells in a card" (`TableTopPages.ts`) has no sort, filter or selection to drive.
- Browser test: `test/table-sort.test.ts`, page `test/table-sort-client/`. It writes the sort, such as `name:descending,age:ascending`, to an `<output>`. It covers pointer sorting only. It has no case for keys, selection or filters. `test/table-column-filters.test.ts` mounts the "Column filters" example and checks where focus lands after Clear filters, by Enter, Space and mouse.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/table"`. Each recipe reloads the page itself.

**Sort by press.** Returns, as `[aria-sort, names]`, the Name heading at the start and after each of three label presses, then `[Name aria-sort, Role aria-sort, names]` after a press on Role, which replaces the sort:

```json
[
  [
    "ascending",
    [
      "Ada Lovelace",
      "Alan Turing",
      "Edsger Dijkstra",
      "Grace Hopper",
      "Katherine Johnson"
    ]
  ],
  [
    "descending",
    [
      "Katherine Johnson",
      "Grace Hopper",
      "Edsger Dijkstra",
      "Alan Turing",
      "Ada Lovelace"
    ]
  ],
  [
    null,
    [
      "Ada Lovelace",
      "Grace Hopper",
      "Alan Turing",
      "Katherine Johnson",
      "Edsger Dijkstra"
    ]
  ],
  [
    "ascending",
    [
      "Ada Lovelace",
      "Alan Turing",
      "Edsger Dijkstra",
      "Grace Hopper",
      "Katherine Johnson"
    ]
  ],
  [
    null,
    "ascending",
    [
      "Ada Lovelace",
      "Grace Hopper",
      "Alan Turing",
      "Edsger Dijkstra",
      "Katherine Johnson"
    ]
  ]
]
```

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Handle", exact: true }) });
  const head = (name) => table.getByRole("columnheader", { name, exact: true });
  const names = () => table.locator("tbody tr td:first-child").allTextContents();
  const sorted = (name, value) => head(name).and(page.locator(value === null ? "th:not([aria-sort])" : `[aria-sort=${value}]`)).waitFor();
  const read = async (name) => [await head(name).getAttribute("aria-sort"), await names()];
  const out = [await read("Name")];
  for (const next of ["descending", null, "ascending"]) {
    await head("Name").getByText("Name", { exact: true }).click();
    await sorted("Name", next);
    out.push(await read("Name"));
  }
  await head("Role").getByRole("button", { name: "Role", exact: true }).click();
  await sorted("Role", "ascending");
  out.push([await head("Name").getAttribute("aria-sort"), ...await read("Role")]);
  return out;
}'
```

**Sort by keyboard.** Two Tabs from Name's button reach Projects' button, described as "Sort ascending". Then Enter, Space and Enter each return the button's next description and the names. The last `true` means focus stayed on the button:

```json
[
  true,
  "Sort ascending",
  [
    "Sort descending",
    [
      "Katherine Johnson",
      "Alan Turing",
      "Grace Hopper",
      "Ada Lovelace",
      "Edsger Dijkstra"
    ]
  ],
  [
    "Clear sort",
    [
      "Edsger Dijkstra",
      "Ada Lovelace",
      "Grace Hopper",
      "Alan Turing",
      "Katherine Johnson"
    ]
  ],
  [
    "Sort ascending",
    [
      "Ada Lovelace",
      "Grace Hopper",
      "Alan Turing",
      "Katherine Johnson",
      "Edsger Dijkstra"
    ]
  ],
  true
]
```

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Handle", exact: true }) });
  const head = (name) => table.getByRole("columnheader", { name, exact: true });
  const button = (name) => head(name).getByRole("button", { name, exact: true });
  const names = () => table.locator("tbody tr td:first-child").allTextContents();
  const sorted = (name, value) => head(name).and(page.locator(value === null ? "th:not([aria-sort])" : `[aria-sort=${value}]`)).waitFor();
  const action = () => page.evaluate(() => (document.activeElement?.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent).join(" "));
  await button("Name").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const onProjects = await button("Projects").evaluate((el) => el === document.activeElement);
  const out = [onProjects, await action()];
  for (const [key, next] of [["Enter", "ascending"], ["Space", "descending"], ["Enter", null]]) {
    await page.keyboard.press(key);
    await sorted("Projects", next);
    out.push([await action(), await names()]);
  }
  out.push(await button("Projects").evaluate((el) => el === document.activeElement));
  return out;
}'
```

**Sort by two columns.** Role, then Shift-click Projects, then Shift+Enter twice. Alan and Edsger are both Members, so only their order changes. The last step drops Projects and keeps Role:

```json
[
  [
    "Sort descending, Priority 1 of 2",
    "Sort descending, Priority 2 of 2",
    [
      "Ada Lovelace",
      "Grace Hopper",
      "Alan Turing",
      "Edsger Dijkstra",
      "Katherine Johnson"
    ]
  ],
  [
    "Clear sort, Priority 2 of 2",
    [
      "Ada Lovelace",
      "Grace Hopper",
      "Edsger Dijkstra",
      "Alan Turing",
      "Katherine Johnson"
    ]
  ],
  [
    "ascending",
    "Sort descending",
    [
      "Ada Lovelace",
      "Grace Hopper",
      "Alan Turing",
      "Edsger Dijkstra",
      "Katherine Johnson"
    ]
  ]
]
```

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Handle", exact: true }) });
  const head = (name) => table.getByRole("columnheader", { name, exact: true });
  const button = (name) => head(name).getByRole("button", { name, exact: true });
  const names = () => table.locator("tbody tr td:first-child").allTextContents();
  const sorted = (name, value) => head(name).and(page.locator(value === null ? "th:not([aria-sort])" : `[aria-sort=${value}]`)).waitFor();
  const described = (name) => button(name).evaluate((el) => el.getAttribute("aria-describedby").split(" ").map((id) => document.getElementById(id)?.textContent).join(", "));
  await button("Role").click();
  await sorted("Role", "ascending");
  await button("Projects").click({ modifiers: ["Shift"] });
  await sorted("Projects", "ascending");
  const out = [[await described("Role"), await described("Projects"), await names()]];
  await button("Projects").focus();
  await page.keyboard.press("Shift+Enter");
  await sorted("Projects", "descending");
  out.push([await described("Projects"), await names()]);
  await page.keyboard.press("Shift+Enter");
  await sorted("Projects", null);
  out.push([await head("Role").getAttribute("aria-sort"), await described("Role"), await names()]);
  return out;
}'
```

**Select by press.** Returns `[["1 selected","mixed",["INV-1041"]],["3 selected","true",["INV-1042","INV-1041","INV-1039"]],["2 selected","mixed",["INV-1041","INV-1039"]],["0 selected","false",[]],[true,0]]`: the count, the select-all state and the `aria-selected` rows at the start, after select-all, after unselecting INV-1042, and after select-all twice. The last pair is INV-1040's disabled checkbox and INV-1038's zero checkboxes.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Invoices", exact: true });
  const all = table.getByRole("checkbox", { name: "Select all rows", exact: true });
  const count = page.getByText(/^\d+ selected$/);
  const read = async () => [
    await count.textContent(),
    await all.evaluate((el) => el.getAttribute("aria-checked") ?? (el.indeterminate ? "mixed" : String(el.checked))),
    await table.locator("tr[aria-selected=true] td:nth-child(2)").allTextContents(),
  ];
  const shows = (n) => page.getByText(`${n} selected`, { exact: true }).waitFor();
  const out = [await read()];
  await all.click();
  await shows(3);
  out.push(await read());
  await table.getByRole("checkbox", { name: "Select INV-1042", exact: true }).click();
  await shows(2);
  out.push(await read());
  await all.click();
  await shows(3);
  await all.click();
  await shows(0);
  out.push(await read());
  const paid = table.getByRole("checkbox", { name: "Select INV-1040", exact: true });
  out.push([await paid.isDisabled(), await table.getByRole("checkbox", { name: "Select INV-1038", exact: true }).count()]);
  return out;
}'
```

**Select by keyboard.** Returns `["true",["Select INV-1042","Select INV-1041","Select INV-1039"],"mixed",["INV-1042","INV-1041"],"2 selected","Select INV-1039"]`: Space on the mixed select-all selects all three, Tab skips the disabled row, Space unselects INV-1039, and Enter then changes nothing.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Invoices", exact: true });
  const all = table.getByRole("checkbox", { name: "Select all rows", exact: true });
  const shows = (n) => page.getByText(`${n} selected`, { exact: true }).waitFor();
  const focused = () => page.evaluate(() => { const el = document.activeElement; return el.getAttribute("aria-label") ?? el.labels?.[0]?.textContent ?? document.getElementById(el.getAttribute("aria-labelledby"))?.textContent ?? el.outerHTML.slice(0, 200); });
  const state = () => all.evaluate((el) => el.getAttribute("aria-checked") ?? (el.indeterminate ? "mixed" : String(el.checked)));
  await all.focus();
  await page.keyboard.press("Space");
  await shows(3);
  const out = [await state()];
  const stops = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press("Tab"); stops.push(await focused()); }
  out.push(stops);
  await page.keyboard.press("Space");
  await shows(2);
  out.push(await state(), await table.locator("tr[aria-selected=true] td:nth-child(2)").allTextContents());
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  out.push(await page.getByText(/^\d+ selected$/).textContent(), await focused());
  return out;
}'
```

**Filter by text.** Returns `[["Design system audit and component inventory"],[["No lines match\nNothing contains “DESIGNzz”."],["Description","Hours","Amount"]],4]`: the match ignores case, the empty state takes one body row under the headings, and clearing the field brings back all 4 rows.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Invoice lines", exact: true });
  const field = page.getByRole("textbox", { name: "Filter lines", exact: true });
  const rows = () => table.locator("tbody tr").evaluateAll((all) => all.map((tr) => tr.cells[0].innerText));
  await field.click();
  await page.keyboard.type("DESIGN");
  await table.getByText("Prototype of the onboarding flow", { exact: true }).waitFor({ state: "detached" });
  const one = await rows();
  await page.keyboard.type("zz");
  await table.getByText("No lines match", { exact: true }).waitFor();
  const none = [await rows(), await table.getByRole("columnheader").allTextContents()];
  await field.fill("");
  await table.getByText("Prototype of the onboarding flow", { exact: true }).waitFor();
  return [one, none, (await rows()).length];
}'
```

**Filter a column by text, to an empty result and back.** Returns `[2,["Thermostat replacement, suite 400"],"thermo",["No matching jobs\nChange or clear the filters.\nClear filters"],5]`: typing alone keeps 2 rows, Apply leaves 1 (Status still filters too), the reopened field holds the applied text, `zzz` empties the table, and Clear filters drops every filter. The recipe times out if focus doesn't enter the field on open or return to the funnel on Apply.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Service jobs", exact: true });
  const funnel = table.getByRole("button", { name: "Filter Summary", exact: true });
  const dialog = page.getByRole("dialog", { name: "Filter Summary", exact: true });
  const jobs = () => table.locator("tbody tr td:first-child").allInnerTexts();
  const open = async () => {
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement?.tagName === "INPUT" && document.activeElement.closest("[role=dialog]"));
  };
  const apply = async () => {
    await dialog.getByRole("button", { name: "Apply", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Filter Summary");
  };
  await funnel.focus();
  await open();
  await page.keyboard.type("thermo");
  const draft = (await jobs()).length;
  await apply();
  const applied = await jobs();
  await open();
  const seeded = await page.evaluate(() => document.activeElement.value);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("zzz");
  await apply();
  const empty = await jobs();
  await table.getByRole("button", { name: "Clear filters", exact: true }).click();
  await table.getByText("Boiler pilot fails to stay lit", { exact: true }).waitFor();
  return [draft, applied, seeded, empty, (await jobs()).length];
}'
```

**Filter by option, then Reset.** Returns `["Scheduled","Overdue",2,["Walk-in freezer overshooting setpoint"],5]`: the seeded and picked options, 2 rows before Apply, the row after it, and all 5 after Reset.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Service jobs", exact: true });
  const funnel = table.getByRole("button", { name: "Filter Status", exact: true });
  const dialog = page.getByRole("dialog", { name: "Filter Status", exact: true });
  const box = dialog.getByRole("combobox");
  const jobs = () => table.locator("tbody tr td:first-child").allInnerTexts();
  const closed = async () => {
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Filter Status");
  };
  const open = async () => {
    await funnel.click();
    await page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
  };
  await open();
  const out = [await box.innerText()];
  await box.click();
  await page.getByRole("option", { name: "Overdue", exact: true }).click();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  out.push(await box.innerText(), (await jobs()).length);
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await closed();
  out.push(await jobs());
  await open();
  await dialog.getByRole("button", { name: "Reset", exact: true }).click();
  await closed();
  out.push((await jobs()).length);
  return out;
}'
```

**Escape drops the draft; apply by keyboard.** Returns `[2,"","Apply",["No matching jobs\nChange or clear the filters.\nClear filters"]]`: Escape on a typed 3 keeps 2 rows, the field reopens empty, two Tabs from it reach Apply, and Enter applies. No scheduled job has 3 visits.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Service jobs", exact: true });
  const dialog = page.getByRole("dialog", { name: "Filter Visits", exact: true });
  const jobs = () => table.locator("tbody tr td:first-child").allInnerTexts();
  const open = () => page.waitForFunction(() => document.activeElement?.tagName === "INPUT" && document.activeElement.closest("[role=dialog]"));
  const closed = async () => {
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Filter Visits");
  };
  await table.getByRole("button", { name: "Filter Visits", exact: true }).click();
  await open();
  await page.keyboard.type("3");
  await page.keyboard.press("Escape");
  await closed();
  const escaped = (await jobs()).length;
  await page.keyboard.press("Enter");
  await open();
  const reopened = await page.evaluate(() => document.activeElement.value);
  await page.keyboard.type("3");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const onApply = await page.evaluate(() => document.activeElement.textContent);
  await page.keyboard.press("Enter");
  await table.getByText("No matching jobs", { exact: true }).waitFor();
  return [escaped, reopened, onApply, await jobs()];
}'
```

**Clear filters by keyboard.** Returns `[true,2,["No matching jobs\nChange or clear the filters.\nClear filters"],5,["group","Service jobs"]]`. The first two values show that Enter in the popover's text field does nothing: the popover stays open with 2 rows. Astryx's popover applies only from its Apply button too. The last is the focused element: the button unmounts with the empty state, so the example's `ClearedFilters` focuses the table's scroll region, which logs `HtmlCommand.focus started` on `TableColumnFilters[]` when `list_entries` has no filter.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const table = page.getByRole("table", { name: "Service jobs", exact: true });
  const funnel = table.getByRole("button", { name: "Filter Summary", exact: true });
  const dialog = page.getByRole("dialog", { name: "Filter Summary", exact: true });
  await funnel.click();
  await page.waitForFunction(() => document.activeElement?.tagName === "INPUT" && document.activeElement.closest("[role=dialog]"));
  await page.keyboard.type("zzz");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  const out = [await dialog.isVisible(), await table.locator("tbody tr").count()];
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Filter Summary");
  out.push(await table.locator("tbody tr").allInnerTexts());
  await table.getByRole("button", { name: "Clear filters", exact: true }).focus();
  await page.keyboard.press("Enter");
  await table.getByText("Boiler pilot fails to stay lit", { exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement !== document.body, null, { timeout: 1000 }).catch(() => {});
  out.push(await table.locator("tbody tr").count(), await page.evaluate(() => [document.activeElement.role, document.activeElement.ariaLabel]));
  return out;
}'
```

- **Read the messages.** `list_entries` with `"filter":"messages"` and `"limit":60` shows:
  - Sort: one `ChangedSort` per press on the path ending `Example[table/sort]/TableSort[]`. The table and its Sort button have no instance of their own. A key press shows the source `click`, because the browser turns Enter and Space on a button into one.
  - Selection: `ClickedRoot` on `TableSelection[]/Checkbox[__xds_selection-INV-1039]` (select-all is `Checkbox[__xds_selection]`), which causes `ChangedSelection` on `TableSelection[]`. `get_entry` on `ClickedRoot` shows the event `{"_tag": "Toggled", "checked": false}`. Enter logs `PressedEnter` with no event.
  - Text filter: one `ChangedQuery` per input on `TableFilter[]`.
  - Column filter: on `TableColumnFilters[]/AstryxTableFilter[summary]`, `RequestedOpenFilter`, one `DraftedFilter` per letter, then `AppliedFilter`, which causes `ChangedFilter` on `TableColumnFilters[]`. The kit's rows are on the same path plus `/Popover[]` and `/Popover[]/Dialog[]`.
- **End state.** `get_state` returns `{"sort": []}` on `TableSort[]` after the keyboard sort, `{"selectedKeys": ["INV-1042", "INV-1041"]}` on `TableSelection[]` after the keyboard selection, and `{"filters": {}}` on `TableColumnFilters[]` after Clear filters. With `zzz` applied, `filters` was `{"status": "scheduled", "summary": "zzz"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/table.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/table-sort.test.ts test/table-column-filters.test.ts` (2 tests).
- **Look.** `vp run parity --only Table`: 50 cases, none differs.

## Gotchas

- After Apply, wait for focus to return to the funnel before you focus or press anything else. Without that wait, the Clear filters by keyboard recipe gave a different last value from run to run.
- A mouse press in a heading's padding doesn't sort, on purpose (`SortCell` in `src/Table.ts`). Press the label or the button.
- An unsorted heading has no `aria-sort` attribute, rather than `none`. Unsorted rows go back to the order of the data.
- The Sort button's name is the column's name and never changes. What the next press does is in its `aria-describedby`.
- `AstryxTableFilter[summary]` keeps its old `draft` in the Model after it closes. The next open seeds it again from the applied value, so a leftover `draft` is not a bug.
- The kit has no table. Sorting, selection and filter logic is in `src/Table.ts`, whose JSDoc lists what is left out. The checkboxes and the popover are the kit's, through `src/CheckboxInput.ts` and `src/Popover.ts`. The rows are the caller's: `sortTableData` and `filterTableData` run in the example, so with the right state and wrong rows, look there.
