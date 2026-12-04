/**
 * Draws every parity case twice, live, with Astryx on the left and the port
 * on the right, for looking at states and behavior by eye. A case whose
 * component owns state (a button's presses, an input's or a control's value,
 * a modal dialog's open state) draws in the behavior harness, between its
 * `Before` and `After` buttons, so it works as in an app; the rest draw as on
 * the parity pages. An inline dialog is drawn open, and the kit's dialog
 * takes Escape across its whole document, so each side of one draws on its
 * own parity page in a frame, where it cannot keep Escape from the other
 * side's modal. `?q=` holds the filter.
 */
import * as astryx from "./astryx.ts";
import { BEHAVIOR_CASES, type Intended } from "./behavior.ts";
import type { Renderer } from "./boxes.ts";
import { type Case, CASES } from "./cases.ts";
import * as effect from "./effect.ts";

const SIDES = [
  ["Astryx", "astryx.html", astryx],
  ["Port", "effect.html", effect],
] as const satisfies readonly (readonly [string, string, Renderer])[];

const isLive = ({ node }: Case) =>
  node.component === "Button" ||
  node.component === "TextInput" ||
  node.component === "SegmentedControl" ||
  (node.component === "Dialog" && node.props.isModal === true);

const isInlineDialog = ({ node }: Case) =>
  node.component === "Dialog" && node.props.isModal !== true;

/**
 * A frame as tall as the parity pages' viewport, since a dialog's height
 * follows its viewport, in a box cut to the case's height.
 */
const frame = (page: string, item: Case) => {
  const box = element("div");
  box.className = "frame";
  const framed = element("iframe");
  framed.loading = "lazy";
  framed.src = `${page}?case=${encodeURIComponent(item.id)}`;
  framed.title = item.id;
  framed.style.width = `${String(item.width + 32)}px`;
  framed.addEventListener("load", () => {
    const cases = framed.contentDocument?.querySelector("#cases");
    if (cases === null || cases === undefined) return;
    new ResizeObserver(() => {
      box.style.height = `${String(cases.getBoundingClientRect().bottom)}px`;
    }).observe(cases);
  });
  box.append(framed);
  return box;
};

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
) => {
  const created = document.createElement(tag);
  if (text !== undefined) created.textContent = text;
  return created;
};

const where = (entry: Intended) =>
  entry.field === "aria"
    ? `aria, ${entry.side} only: ${entry.line}`
    : `${entry.field}, step ${String(entry.step)}`;

const notes = (item: Case) => {
  const rows: (readonly [string, string, boolean])[] = [];
  if (item.state !== undefined) {
    rows.push([
      "state",
      `${item.state.pseudo} on "${item.state.target}"`,
      false,
    ]);
  }
  if (item.expectedDiff !== undefined) {
    rows.push([
      item.expectedDiff.isBug === true
        ? "expected diff (bug)"
        : "expected diff",
      item.expectedDiff.reason,
      item.expectedDiff.isBug === true,
    ]);
  }
  for (const behavior of BEHAVIOR_CASES.filter(
    (candidate) => candidate.case === item.id,
  )) {
    for (const entry of behavior.intended) {
      rows.push([
        entry.isBug === true ? "intended (bug)" : "intended",
        `${behavior.id}, ${where(entry)}: ${entry.reason}`,
        entry.isBug === true,
      ]);
    }
  }
  const list = element("dl");
  for (const [term, detail, isBug] of rows) {
    const description = element("dd", detail);
    if (isBug) description.dataset.bug = "";
    list.append(element("dt", term), description);
  }
  return list;
};

const row = (item: Case) => {
  const section = element("section");
  section.className = "row";
  section.dataset.case = item.id;
  section.dataset.search = `${item.id} ${item.node.component}`.toLowerCase();
  const sides = element("div");
  sides.className = "sides";
  section.append(element("h2", item.id), notes(item), sides);
  for (const [label, page, renderer] of SIDES) {
    const side = element("div");
    side.className = "side";
    side.append(element("h3", label));
    sides.append(side);
    if (isInlineDialog(item)) {
      side.append(frame(page, item));
      continue;
    }
    const box = element("div");
    box.style.width = `${String(item.width)}px`;
    side.append(box);
    if (isLive(item)) renderer.drawLive(item.id, box);
    else renderer.draw(item, box);
  }
  return section;
};

const main = document.querySelector("#rows");
const filter = document.querySelector<HTMLInputElement>("#filter");
const count = document.querySelector("#count");
if (main === null || filter === null || count === null) {
  throw new Error("the gallery page lacks #rows, #filter or #count");
}
const rows = CASES.map(row);
main.append(...rows);

const apply = () => {
  const query = filter.value.trim().toLowerCase();
  let shown = 0;
  for (const section of rows) {
    section.hidden = !(section.dataset.search ?? "").includes(query);
    if (!section.hidden) shown += 1;
  }
  count.textContent = `${String(shown)} of ${String(rows.length)} cases`;
  const url = new URL(location.href);
  if (query === "") url.searchParams.delete("q");
  else url.searchParams.set("q", query);
  history.replaceState(null, "", url);
};
filter.value = new URLSearchParams(location.search).get("q") ?? "";
filter.addEventListener("input", apply);
apply();
