/**
 * Draws every parity case twice, live, with Astryx on the left and the port
 * on the right, for looking at states by eye. A case whose component owns
 * state (an input's or a control's value, a modal dialog's open state) draws
 * in a component that keeps it, so it works as in an app; the rest draw as on
 * the parity pages. An inline dialog is drawn open, and the kit's dialog
 * takes Escape across its whole document, so each side of one draws in an
 * empty frame of its own, where it cannot keep Escape from the other side's
 * modal. This page's modules draw it there, so no frame loads its own.
 * `?q=` holds the filter.
 */
import * as astryx from "./astryx.ts";
import type { Renderer } from "./boxes.ts";
import { type Case, CASES } from "./cases.ts";
import * as effect from "./effect.ts";

const SIDES = [
  ["Astryx", astryx],
  ["Port", effect],
] as const satisfies readonly (readonly [string, Renderer])[];

/**
 * The parity pages' CSS, as this page has parsed it, less the gallery's own,
 * read once by the first frame that loads.
 */
let parityCss: string | undefined;
const readParityCss = () =>
  [...document.styleSheets]
    .filter((sheet) => sheet.href?.endsWith("gallery.css") !== true)
    .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
    .join("\n");

const isInlineDialog = ({ node }: Case) =>
  node.component === "Dialog" && node.props.isModal !== true;

/**
 * A frame as tall as the parity pages' viewport, since a dialog's height
 * follows its viewport, in a box cut to the case's height. Its document gets
 * this page's theme and styles, and a `#cases` with the case's box, as on a
 * parity page.
 */
const frame = (renderer: Renderer, item: Case) => {
  const box = element("div");
  box.className = "frame";
  const iframe = element("iframe");
  iframe.title = item.id;
  iframe.style.width = `${String(item.width + 32)}px`;
  iframe.srcdoc = "<!doctype html>";
  box.append(iframe);
  iframe.addEventListener("load", () => {
    const framedDocument = iframe.contentDocument;
    if (framedDocument === null) throw new Error(`no frame for ${item.id}`);
    for (const { name, value } of document.documentElement.attributes) {
      framedDocument.documentElement.setAttribute(name, value);
    }
    const style = framedDocument.createElement("style");
    parityCss ??= readParityCss();
    style.textContent = parityCss;
    framedDocument.head.append(style);
    const cases = framedDocument.createElement("main");
    cases.id = "cases";
    const caseBox = framedDocument.createElement("div");
    caseBox.style.width = `${String(item.width)}px`;
    cases.append(caseBox);
    framedDocument.body.append(cases);
    renderer.draw(item, caseBox);
    new ResizeObserver(() => {
      box.style.height = `${String(cases.getBoundingClientRect().bottom)}px`;
    }).observe(cases);
  });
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

const notes = (item: Case) => {
  const rows: (readonly [string, string, boolean])[] = [];
  if (item.state !== undefined) {
    rows.push([
      "state",
      "pointer" in item.state
        ? `pointer at ${String(item.state.pointer.x)}, ${String(item.state.pointer.y)}`
        : `${item.state.pseudo} on "${item.state.target}"`,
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
  for (const [label, renderer] of SIDES) {
    const side = element("div");
    side.className = "side";
    side.append(element("h3", label));
    sides.append(side);
    if (isInlineDialog(item)) {
      side.append(frame(renderer, item));
      continue;
    }
    const box = element("div");
    box.style.width = `${String(item.width)}px`;
    side.append(box);
    renderer.drawLive(item, box);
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
