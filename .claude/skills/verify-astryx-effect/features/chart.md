# Chart

Marks drawn in an SVG image. With `tooltip`, the pointer or the arrow keys choose one active point, and a card shows its values. With `isPointPressable`, a click or Enter on a point emits it to the page.

## Sub-features

- `ch-hover-row`: over a line, area or bar chart, the pointer makes the nearest row active, at any height in the plot. Leaving the plot clears it.
- `ch-hover-dot`: over a chart of dots alone (point mode), the pointer makes the nearest dot active, within the dot's radius plus 8px. Beyond every reach, nothing is active.
- `ch-keys`: Tab reaches the chart. ArrowRight, ArrowLeft, Home and End move the active point and announce it. Escape or losing focus clears it.
- `ch-press`: a click on a bar, or in the column above it, presses that row.
- `ch-enter`: Enter presses the point that the keys reached.

## How to get to it (user POV)

- `${URL}components/chart`. Sources are in `site/showcase/chart/examples/`. Each chart is an `img` whose name starts with `Chart of`, unless it has a title.
  - "Lines over categories" (`ChartLines.ts`): `img "Chart of revenue and cost by month"`, six rows, Jan to Jun.
  - "Dots" (`ChartDots.ts`): `img "Chart of score by release"`, nine dots of radius 5, in point mode.
  - "Pressing a point" (`ChartPressPoint.ts`): `img "Chart of items by collection"`, four bars. The text under it starts as `Click a bar to open its collection.` and becomes `Opening <collection>`.
- Browser tests: `test/chart-active-point.test.ts` (keys, hover, point mode, pen and touch, data changes), `test/chart-press.test.ts` (which row and series a click emits) and `test/chart-first-paint.test.ts` (labels and caps before the width is measured, no interaction). Each has its page in `test/<name>-client/`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/chart"`. Each recipe reloads the page itself, and takes every coordinate from a bounding box.

**Hover a row, then leave.** Returns `["Feb\nrevenue\n48\ncost\n30","May\nrevenue\n61\ncost\n37",0]`: the card for two columns, then the number of cards after the pointer leaves the plot.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const image = page.getByRole("img", { name: "Chart of revenue and cost by month", exact: true });
  const columns = image.locator("svg > rect[fill=transparent]");
  const card = page.getByRole("tooltip");
  await image.scrollIntoViewIfNeeded();
  await columns.nth(5).waitFor();
  const plot = await columns.nth(0).locator("..").boundingBox();
  const seen = [];
  for (const [month, i] of [["Feb", 1], ["May", 4]]) {
    const box = await columns.nth(i).boundingBox();
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
    await card.filter({ hasText: month }).waitFor();
    seen.push(await card.innerText());
  }
  await page.mouse.move(plot.x + plot.width / 2, plot.y - 15);
  await card.waitFor({ state: "detached" });
  return [...seen, await card.count()];
}'
```

**Hover a dot.** Returns `["2.0\n2",0,0,"1.0\n4","1.0\n4",0]`: the card with the pointer 10px from a dot, the ring's offset from that dot's center in pixels, the number of cards at 16px, the card at 40% and at 60% of the way between two neighboring dots, and the number of cards after leaving. The two neighbors have the same text, so the recipe waits for the ring to sit on the nearer one and times out if it doesn't.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const image = page.getByRole("img", { name: "Chart of score by release", exact: true });
  const dots = image.locator(`circle[opacity="0.8"]`);
  const card = page.getByRole("tooltip");
  await image.scrollIntoViewIfNeeded();
  await dots.nth(8).waitFor();
  const at = async (i) => {
    const box = await dots.nth(i).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const ring = image.locator(`circle[stroke-width="2"]`);
  const seen = [];
  const low = await at(5);
  await page.mouse.move(low.x + 10, low.y);
  await card.waitFor();
  const r = await ring.boundingBox();
  seen.push(await card.innerText(), Math.round(r.x + r.width / 2 - low.x));
  await page.mouse.move(low.x + 16, low.y);
  await card.waitFor({ state: "detached" });
  seen.push(await card.count());
  const [left, right] = [await at(1), await at(2)];
  for (const [share, dot] of [[0.4, left], [0.6, right]]) {
    await page.mouse.move(left.x + (right.x - left.x) * share, left.y);
    await card.filter({ hasText: "1.0" }).waitFor();
    await page.waitForFunction((x) => {
      const box = document.querySelector(`svg[aria-label="Chart of score by release"] circle[stroke-width="2"]`)?.getBoundingClientRect();
      return box !== undefined && Math.abs(box.x + box.width / 2 - x) < 1;
    }, dot.x);
    seen.push(await card.innerText());
  }
  await page.mouse.move(left.x, left.y - 150);
  await card.waitFor({ state: "detached" });
  return [...seen, await card.count()];
}'
```

**Step by keyboard.** Returns `["Jan, revenue 42, cost 28","Feb, revenue 48, cost 30","Jun, revenue 74, cost 41","Jun, revenue 74, cost 41","May, revenue 61, cost 37","Jan, revenue 42, cost 28","",true,"Jun, revenue 74, cost 41","",false]`. The first six are the live region after ArrowRight, ArrowRight, End, ArrowRight (it stops at the last row), ArrowLeft and Home. Then Escape empties it and focus stays on the chart. ArrowLeft with nothing active picks the last row. Tab clears it and focus leaves.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const image = page.getByRole("img", { name: "Chart of revenue and cost by month", exact: true });
  const card = page.getByRole("tooltip");
  const live = image.locator(`xpath=following-sibling::*[@aria-live="polite"]`);
  await image.locator("svg > rect[fill=transparent]").nth(5).waitFor();
  await image.focus();
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "img");
  const seen = [];
  for (const [key, month] of [["ArrowRight", "Jan"], ["ArrowRight", "Feb"], ["End", "Jun"], ["ArrowRight", "Jun"], ["ArrowLeft", "May"], ["Home", "Jan"]]) {
    await page.keyboard.press(key);
    await card.filter({ hasText: month }).waitFor();
    seen.push(await live.textContent());
  }
  await page.keyboard.press("Escape");
  await card.waitFor({ state: "detached" });
  seen.push(await live.textContent(), await image.evaluate((node) => node === document.activeElement));
  await page.keyboard.press("ArrowLeft");
  await card.filter({ hasText: "Jun" }).waitFor();
  seen.push(await live.textContent());
  await page.keyboard.press("Tab");
  await card.waitFor({ state: "detached" });
  return [...seen, await live.textContent(), await image.evaluate((node) => node === document.activeElement)];
}'
```

**Step through dots.** Returns `["1.0, 3","1.0, 4","1.0, 4","1.1, 4","1.1, 5","2.0, 2","2.0, 5","2.0, 5","2.0, 5"]`, one stop per dot. Equal texts are different dots: the recipe waits for the ring to move each time.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const image = page.getByRole("img", { name: "Chart of score by release", exact: true });
  const live = image.locator(`xpath=following-sibling::*[@aria-live="polite"]`);
  const ring = image.locator(`circle[stroke-width="2"]`);
  await image.locator(`circle[opacity="0.8"]`).nth(8).waitFor();
  await image.focus();
  const seen = [];
  let x = -1;
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction((last) => { const c = document.querySelector(`svg[aria-label="Chart of score by release"] circle[stroke-width="2"]`); return c && Number(c.getAttribute("cx")) !== last; }, x);
    x = Number(await ring.getAttribute("cx"));
    seen.push(await live.textContent());
  }
  return seen;
}'
```

**Press a point.** Returns `["Click a bar to open its collection.","Opening Footwear","Opening Knitwear","Knitwear\n35"]`: the text before, after a click inside a bar, and after a click at the top of another bar's column, then the card.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const image = page.getByRole("img", { name: "Chart of items by collection", exact: true });
  const columns = image.locator("svg > rect[fill=transparent]");
  const bars = image.locator("g > rect[fill=transparent]");
  const text = page.getByText(/^(Click a bar to open its collection\.|Opening .+)$/);
  await image.scrollIntoViewIfNeeded();
  await bars.nth(3).waitFor();
  const seen = [await text.textContent()];
  const bar = await bars.nth(1).boundingBox();
  await page.mouse.click(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.getByText("Opening Footwear", { exact: true }).waitFor();
  seen.push(await text.textContent());
  const column = await columns.nth(2).boundingBox();
  await page.mouse.click(column.x + column.width / 2, column.y + 2);
  await page.getByText("Opening Knitwear", { exact: true }).waitFor();
  return [...seen, await text.textContent(), await page.getByRole("tooltip").innerText()];
}'
```

**Press by Enter.** Returns `[1,"Opening Accessories","Accessories\n90"]`. The 1 shows that Enter with no active point, and End, pressed nothing.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const image = page.getByRole("img", { name: "Chart of items by collection", exact: true });
  const card = page.getByRole("tooltip");
  await image.locator("g > rect[fill=transparent]").nth(3).waitFor();
  await image.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await card.filter({ hasText: "Accessories" }).waitFor();
  const before = await page.getByText("Click a bar to open its collection.", { exact: true }).count();
  await page.keyboard.press("Enter");
  const opening = page.getByText("Opening Accessories", { exact: true });
  await opening.waitFor();
  return [before, await opening.textContent(), await card.innerText()];
}'
```

**Read the messages.** `list_entries` with `"filter":"messages"` shows them on the chart's instance, whose path ends `Example[chart/lines]/ChartLines[]/AstryxChart[]` (or `[chart/dots]/ChartDots[]`, `[chart/press-point]/ChartPressPoint[]`).

- Hover: one `Hovered` per change of the active point, then `Left`. `get_entry` shows the source `pointerenter` on a row chart, and the mount `Chart.TrackPointer` in point mode, with every dot's position in its args.
- Keys: one `PressedKey` per key, with `"key": "ArrowRight"` and the source `keydown`, then `Blurred` after Tab. ArrowRight on the last row logs `changed: false`.
- Press: `ClickedPoint`, then `PressedCollection` on `ChartPressPoint[]` with `causedBy` set to its seq. By keyboard, `PressedKey` with `"key": "Enter"` causes it. A click inside a bar carries `"series": "items"`, and a click above it carries no `series`. Both `ClickedPoint` and that `PressedKey` log `changed: false`, because they only emit.

**End state.** `get_state` on the chart's instance after a hover shows `"active": {"index": 1, "series": 0, "mode": "row", "by": "pointer"}`. `mode` is `point` on the dots, and `by` is `keyboard` after a key. After leaving, Escape or blur, `active` is `null`.

**Regression.** `vp test run test/chart-active-point.test.ts test/chart-press.test.ts test/chart-first-paint.test.ts`: 3 tests.

**Look.** `vp run parity --only Chart`: 91 cases, which include `ChartLegend` and `ChartSwatch`. The 14 that draw a tooltip card differ as expected, by up to half a pixel in the card's position: `chart-format-number-tooltip`, `chart-format-size-tooltip`, `chart-format-tooltip` and the 11 `chart-tooltip-*` cases in the summary.

## Gotchas

- Wait for the hit areas (`rect[fill=transparent]`) or the dots' `circle` elements before you read a box. The chart draws before it measures its width, and point mode starts only once measured (`isPointMode` in `src/chartLayout.ts`).
- The showcase has no pressable dot chart, so pressing a dot, dragging between dots, and pen and touch are covered only by `test/chart-active-point.test.ts`.
- A hover is not announced: the live region is only for keys. Read `getByRole("tooltip")` for hover, and the `aria-live` element for keys.
- Enter with no active point logs no message. That is `onKey` in `src/Chart.ts` dropping it, not a lost key. Escape does the same unless a key chose the point, so it does not dismiss a hovered card.
- `Model.announcement` keeps its last text after Escape or blur, while the live region is empty. Read `active` to tell whether a point is active.
- There is no kit component behind this. The behavior is in `src/Chart.ts`, whose keys step through the kit's `ListNavigation`, the picking in `pickPoint` and `chartTargets` in `src/chartLayout.ts`, and the card in `src/ChartTooltip.ts`, placed by the kit's `Positioning`.
