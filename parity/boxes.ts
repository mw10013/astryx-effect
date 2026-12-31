import { type Case, CASE_FOLDERS, CASES } from "./cases.ts";

/**
 * A case whose node's props set `isModal`, such as a modal `Dialog` or a
 * `Drawer`: it draws in the top layer over the whole page, which a box can't
 * hold. `scripts/parity.ts` opens each on a page of its own and screenshots
 * the viewport. The flag rides on the node, so a port's own folder declares
 * it.
 */
export const isModal = ({ node }: Case) =>
  "isModal" in node.props && node.props.isModal === true;

/**
 * Appends one box per case to `#cases`, the element `scripts/parity.ts`
 * screenshots, and pairs each with its case. A case's state rides on its box
 * as `data-state`, its JSON, for the script to apply. Both pages build the
 * boxes with this same DOM code, so only the case inside differs between them.
 * `<html data-cases>` lists every case for the script: its id, whether it is
 * modal, its viewport width, its expected difference, whether it draws
 * nothing, and the folders whose code draws it.
 *
 * With `?cases=<id>,<id>`, the page draws those cases; without, it draws
 * every case but the modal ones.
 */
export const boxes = (
  kindFolders: ReadonlyMap<string, string>,
): readonly (readonly [Case, HTMLElement])[] => {
  const main = document.querySelector("#cases");
  if (main === null) throw new Error("the page has no #cases");
  const only = new URLSearchParams(location.search).get("cases")?.split(",");
  document.documentElement.dataset.cases = JSON.stringify(
    CASES.map((item) => ({
      id: item.id,
      isModal: isModal(item),
      viewport: item.viewport ?? null,
      expectedDiff: item.expectedDiff ?? null,
      drawsNothing: item.drawsNothing === true,
      folders: drawnBy(item, kindFolders),
    })),
  );
  return CASES.filter((item) =>
    only === undefined ? !isModal(item) : only.includes(item.id),
  ).map((item) => {
    const box = document.createElement("div");
    box.dataset.case = item.id;
    if (item.state !== undefined)
      box.dataset.state = JSON.stringify(item.state);
    box.style.width = `${String(item.width)}px`;
    main.append(box);
    return [item, box] as const;
  });
};

/**
 * The case's own folder and the folder of each node kind anywhere in it, in
 * its tree or its props, since a container draws its children through their
 * own folders' renderers.
 */
const drawnBy = (item: Case, kindFolders: ReadonlyMap<string, string>) => {
  const folders = new Set([CASE_FOLDERS.get(item.id) ?? item.id]);
  const visit = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    const kind = (value as { readonly component?: unknown }).component;
    const folder = typeof kind === "string" ? kindFolders.get(kind) : undefined;
    if (folder !== undefined) folders.add(folder);
    for (const child of Object.values(value)) visit(child);
  };
  visit(item.node);
  return [...folders];
};

/** How one side draws a case: as the table has it, or live. */
export interface Renderer {
  readonly draw: (item: Case, box: HTMLElement) => void;
  /**
   * Draws a case whose component owns state (an input's or a control's value,
   * a modal dialog's open state) in a component that keeps it, so it works
   * as in an app, and any other case as `draw` does.
   */
  readonly drawLive: (item: Case, box: HTMLElement) => void;
  /** The folder that draws each node kind. */
  readonly KIND_FOLDERS: ReadonlyMap<string, string>;
}

export const page = ({ draw, KIND_FOLDERS }: Renderer) => {
  if (new URLSearchParams(location.search).get("theme") === "light") {
    document.documentElement.dataset.theme = "light";
  }
  for (const [item, box] of boxes(KIND_FOLDERS)) draw(item, box);
};
